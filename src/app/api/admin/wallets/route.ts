import { NextResponse } from "next/server";
import { readStore, updateStore } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  creditUser,
  debitUser,
  ensureWalletCollections,
  roundUsd,
} from "@/lib/wallet/ledger";

export async function GET() {
  const auth = await requireUser(["admin"]);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const store = await readStore();
  const users = store.users
    .filter((u) => u.role !== "admin")
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      country: u.country,
      verified: u.verified,
      active: u.active,
      walletBalance: Number(u.walletBalance || 0),
      joinedAt: u.joinedAt,
    }))
    .sort((a, b) => b.id - a.id);
  const deposits = [...(store.walletDeposits || [])].sort((a, b) => b.id - a.id);
  const withdrawals = [...(store.walletWithdrawals || [])].sort((a, b) => b.id - a.id);
  return NextResponse.json({ users, deposits, withdrawals });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const action = String(body.action || "");
  const userId = Number(body.userId);
  const amount = Number(body.amount);

  try {
    await updateStore((data) => {
      ensureWalletCollections(data);

      if (action === "approve" || action === "reject") {
        const dep = data.walletDeposits!.find((d) => d.id === Number(body.depositId));
        if (!dep || dep.status !== "pending") return;
        if (action === "approve") {
          dep.status = "approved";
          dep.note = dep.note || "Approved by admin";
          if (!dep.ledgerId) {
            const entry = creditUser(data, dep.userId, dep.amount, "deposit", {
              status: "completed",
              note: `Deposit approved by admin`,
              depositId: dep.id,
              network: dep.network,
              txHash: dep.txHash,
              address: dep.address,
            });
            dep.ledgerId = entry?.id ?? null;
          }
        } else {
          dep.status = "rejected";
          dep.note = String(body.note || "Rejected by admin");
        }
        return;
      }

      if (
        action === "pay_withdraw" ||
        action === "reject_withdraw" ||
        action === "process_withdraw"
      ) {
        const wd = data.walletWithdrawals!.find((w) => w.id === Number(body.withdrawalId));
        if (!wd) throw new Error("Withdrawal not found");
        if (action === "process_withdraw") {
          if (wd.status !== "pending") throw new Error("Only pending withdrawals can move to processing.");
          wd.status = "processing";
          wd.updatedAt = new Date().toISOString();
          wd.note = "Escrow is sending USDT";
          return;
        }
        if (action === "pay_withdraw") {
          if (wd.status !== "pending" && wd.status !== "processing") {
            throw new Error("This withdrawal is already closed.");
          }
          wd.status = "paid";
          wd.paidAt = new Date().toISOString();
          wd.updatedAt = wd.paidAt;
          wd.txHash = String(body.txHash || "").trim() || wd.txHash || null;
          wd.note = wd.txHash ? `Paid · ${wd.txHash}` : "Paid by escrow";
          const led = data.walletLedger!.find((e) => e.id === wd.ledgerId);
          if (led) {
            led.status = "completed";
            led.txHash = wd.txHash;
            led.updatedAt = wd.paidAt;
            led.note = `Withdrawal paid · ${wd.network === "USDT_BEP20" ? "BEP20" : "TRC20"}`;
          }
          return;
        }
        if (action === "reject_withdraw") {
          if (wd.status !== "pending" && wd.status !== "processing") {
            throw new Error("This withdrawal is already closed.");
          }
          wd.status = "rejected";
          wd.updatedAt = new Date().toISOString();
          wd.note = String(body.note || "Rejected by admin");
          creditUser(data, wd.userId, wd.amount, "withdrawal_cancel", {
            status: "canceled",
            note: `Withdrawal #${wd.id} rejected — balance restored`,
            withdrawalId: wd.id,
            network: wd.network,
            address: wd.address,
          });
          const led = data.walletLedger!.find((e) => e.id === wd.ledgerId);
          if (led) {
            led.status = "canceled";
            led.updatedAt = wd.updatedAt;
          }
          return;
        }
      }

      const u = data.users.find((x) => x.id === userId);
      if (!u || u.role === "admin") return;
      if (action === "set" && Number.isFinite(amount) && amount >= 0) {
        const next = roundUsd(amount);
        const cur = roundUsd(Number(u.walletBalance || 0));
        const delta = roundUsd(next - cur);
        if (delta > 0) {
          creditUser(data, u.id, delta, "admin_credit", {
            note: `Admin set balance to ${next.toFixed(2)} USDT`,
          });
        } else if (delta < 0) {
          debitUser(data, u.id, Math.abs(delta), "admin_debit", {
            note: `Admin set balance to ${next.toFixed(2)} USDT`,
          });
        } else {
          u.walletBalance = next;
        }
      }
      if (action === "credit" && Number.isFinite(amount) && amount !== 0) {
        if (amount > 0) {
          creditUser(data, u.id, amount, "admin_credit", {
            note: String(body.note || "Admin credit"),
          });
        } else {
          debitUser(data, u.id, Math.abs(amount), "admin_debit", {
            note: String(body.note || "Admin debit"),
          });
        }
      }
      if (action === "verify") u.verified = true;
      if (action === "unverify") u.verified = false;
      if (action === "profile") {
        if (body.name) u.name = String(body.name).trim().slice(0, 80);
        if (body.country !== undefined) u.country = String(body.country).slice(0, 80);
        if (body.bio !== undefined) u.bio = String(body.bio).slice(0, 500);
      }
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
