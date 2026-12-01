import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { readStore, updateStore } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { attachCryptoPayment, paymentView } from "@/lib/crypto/apply";
import { explorerTx } from "@/lib/crypto/constants";
import { scanCryptoPayments } from "@/lib/crypto/monitor";
import { addSystemMessage } from "@/lib/db";
import type { CryptoAsset } from "@/lib/types";
import { debitUser } from "@/lib/wallet/ledger";

function canSee(
  order: { buyerId: number | null; buyerEmail: string; sellerId: number },
  user: { id: number; role: string; email: string } | null,
  email: string
) {
  if (user && (user.role === "admin" || user.id === order.buyerId || user.id === order.sellerId)) {
    return true;
  }
  if (user && order.buyerEmail.toLowerCase() === user.email.toLowerCase()) return true;
  if (email && order.buyerEmail.toLowerCase() === email) return true;
  return false;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const email = new URL(req.url).searchParams.get("email")?.trim().toLowerCase() || "";
  const user = await getCurrentUser();
  const before = await readStore();
  const order = before.orders.find((o) => o.id === Number(id));
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!canSee(order, user, email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (order.status === "awaiting_payment" && order.coin !== "Wallet balance") {
    await scanCryptoPayments();
  }
  const store = await readStore();
  const fresh = store.orders.find((o) => o.id === order.id)!;
  const pay = (store.cryptoPayments || []).find((p) => p.id === fresh.payId) ||
    (store.cryptoPayments || []).find(
      (p) => p.orderId === fresh.id && p.status !== "cancelled"
    );
  const view = paymentView(fresh, pay);
  let qrSvg = "";
  if (view.address) {
    qrSvg = await QRCode.toString(view.address, {
      type: "svg",
      margin: 1,
      width: 220,
      color: { dark: "#1a1408", light: "#ffffff" },
    });
  }
  return NextResponse.json({
    ...view,
    serverNow: new Date().toISOString(),
    explorer: view.txHash ? explorerTx(view.network, view.txHash) : null,
    qrSvg,
    lateNote:
      "There is no payment countdown. Send the exact USDT amount on the selected network whenever you are ready. Escrow marks the order paid after confirmations.",
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const user = await getCurrentUser();
  const payWith = String(body.payWith || "");

  if (payWith === "wallet") {
    try {
      await updateStore((data) => {
        const order = data.orders.find((o) => o.id === Number(id));
        if (!order) throw new Error("Order not found");
        if (!user) throw new Error("Log in to pay with wallet balance.");
        const isBuyer =
          user.id === order.buyerId ||
          order.buyerEmail.toLowerCase() === user.email.toLowerCase() ||
          user.role === "admin";
        if (!isBuyer) throw new Error("Only the buyer can pay this order.");
        if (order.status !== "awaiting_payment") {
          throw new Error("This order is no longer waiting for payment.");
        }
        if (order.payTxHash) throw new Error("A transfer is already linked to this order.");
        const payer = data.users.find((u) => u.id === user.id);
        if (!payer) throw new Error("Log in to pay with wallet balance.");
        const bal = Number(payer.walletBalance || 0);
        const due = Math.round(Number(order.total || 0) * 100) / 100;
        if (bal < due) throw new Error("Not enough wallet balance. Deposit USDT first.");
        debitUser(data, payer.id, due, "deal_hold", {
          note: `Escrow hold · deal #${order.id}`,
          orderId: order.id,
        });
        for (const pay of data.cryptoPayments || []) {
          if (
            pay.orderId === order.id &&
            !pay.txHash &&
            (pay.status === "waiting" ||
              pay.status === "detected" ||
              pay.status === "confirming")
          ) {
            pay.status = "cancelled";
            pay.reason = "Buyer paid from wallet balance";
          }
        }
        order.coin = "Wallet balance";
        order.paymentDueAt = null;
        order.buyerMarkedPaid = true;
        order.paymentProof = "Paid from wallet balance";
        order.paymentInstructions = `Paid ${due.toFixed(2)} USDT from the buyer wallet. Funds are held in escrow.`;
        order.payId = null;
        order.payStatus = null;
        order.payNetwork = null;
        order.payAddress = null;
        order.payExpectedMicro = null;
        order.payReceivedMicro = null;
        order.payTxHash = null;
        order.payConfirmations = 0;
        const hours = order.deliveryWindowHours || data.settings.deliveryWindowHours || 24;
        order.deliveryWindowHours = hours;
        if (!order.deliveryDueAt) {
          order.deliveryDueAt = new Date(Date.now() + hours * 60 * 60_000).toISOString();
        }
        order.status = "funds_held";
        addSystemMessage(
          order,
          `Paid ${due.toFixed(2)} USDT from the buyer wallet. Funds are held in escrow.`
        );
        addSystemMessage(
          order,
          order.sellerAcceptedAt
            ? "Seller already accepted. The deal has started. Mark it delivered when the work is finished. There is no 24-hour delivery limit."
            : `Seller has until ${new Date(order.deliveryDueAt).toLocaleString()} to accept. If there is no response, the buyer can cancel.`
        );
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Failed" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, paid: "wallet" });
  }

  const network = String(body.network || "") as CryptoAsset;
  if (network !== "USDT_TRC20" && network !== "USDT_BEP20") {
    return NextResponse.json({ error: "Choose USDT TRC20 or USDT BEP20." }, { status: 400 });
  }
  try {
    await updateStore((data) => {
      const order = data.orders.find((o) => o.id === Number(id));
      if (!order) throw new Error("Order not found");
      if (!canSee(order, user, email)) throw new Error("Forbidden");
      if (order.status !== "awaiting_payment") throw new Error("This order is no longer waiting for payment.");
      const current = (data.cryptoPayments || []).find((p) => p.id === order.payId);
      if (current?.txHash) throw new Error("A transfer is already linked to this order.");
      attachCryptoPayment(data, order, network);
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
