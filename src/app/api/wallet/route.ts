import { NextResponse } from "next/server";
import { nextId, readStore, updateStore } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { takenMicros } from "@/lib/crypto/apply";
import { assignExpectedMicro } from "@/lib/crypto/match";
import { microToUsd, usdToMicro } from "@/lib/crypto/money";
import { scanCryptoPayments } from "@/lib/crypto/monitor";
import {
  DEFAULT_CRYPTO_WALLETS,
  type CryptoAsset,
  type CryptoWallet,
  type StoreData,
} from "@/lib/types";
import {
  buildWalletActivity,
  createWithdrawal,
  creditUser,
  ensureWalletCollections,
  roundUsd,
} from "@/lib/wallet/ledger";

/** Always expose TRC20 + BEP20 for deposits (saved address, else platform default). */
function depositWallets(store: StoreData): CryptoWallet[] {
  return DEFAULT_CRYPTO_WALLETS.map((def) => {
    const saved = (store.settings.cryptoWallets || []).find(
      (w) => w.asset === def.asset
    );
    const address = (saved?.address || def.address || "").trim();
    return {
      asset: def.asset,
      label: def.label,
      network: def.network,
      address,
      enabled: !!address,
    };
  }).filter((w) => w.address);
}

function resolveWallet(data: StoreData, network: CryptoAsset) {
  const saved = (data.settings.cryptoWallets || []).find(
    (w) => w.asset === network && (w.address || "").trim()
  );
  if (saved?.address?.trim()) {
    return { ...saved, address: saved.address.trim(), enabled: true };
  }
  const fallback = DEFAULT_CRYPTO_WALLETS.find((w) => w.asset === network);
  if (fallback?.address?.trim()) {
    return { ...fallback, address: fallback.address.trim(), enabled: true };
  }
  return null;
}

export async function GET() {
  const auth = await requireUser(["buyer", "seller", "admin"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  let store = await readStore();
  const waiting = (store.walletDeposits || []).some(
    (d) => d.userId === auth.user!.id && d.status === "pending"
  );
  if (waiting) {
    try {
      await scanCryptoPayments({ force: true, lookbackMs: 48 * 60 * 60 * 1000 });
      store = await readStore();
    } catch {
      /* show the last saved balance if a chain read fails */
    }
  }
  const activity = buildWalletActivity(store, auth.user.id);
  return NextResponse.json({
    balance: activity.balance,
    available: activity.available,
    pendingDeposit: activity.pendingDeposit,
    pendingWithdraw: activity.pendingWithdraw,
    deposits: activity.deposits,
    withdrawals: activity.withdrawals,
    ledger: activity.ledger,
    inProgress: activity.inProgress,
    refunds: activity.refunds,
    canceled: activity.canceled,
    wallets: depositWallets(store),
  });
}

/** Deposit watch, withdraw request, or cancel a pending withdrawal. */
export async function POST(req: Request) {
  const auth = await requireUser(["buyer", "seller", "admin"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const action = String(body.action || "deposit");

  if (action === "withdraw") {
    try {
      let row = null as ReturnType<typeof createWithdrawal> | null;
      await updateStore((data) => {
        row = createWithdrawal(
          data,
          auth.user!.id,
          Number(body.amount),
          body.network as CryptoAsset,
          String(body.address || "")
        );
      });
      return NextResponse.json({
        ok: true,
        withdrawal: row,
        message:
          "Withdrawal requested. Escrow will send USDT to your address. Balance is held until paid or canceled.",
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Failed" },
        { status: 400 }
      );
    }
  }

  if (action === "cancel_withdraw") {
    try {
      await updateStore((data) => {
        ensureWalletCollections(data);
        const wd = (data.walletWithdrawals || []).find(
          (w) => w.id === Number(body.withdrawalId) && w.userId === auth.user!.id
        );
        if (!wd) throw new Error("Withdrawal not found.");
        if (wd.status !== "pending") {
          throw new Error("Only pending withdrawals can be canceled.");
        }
        wd.status = "canceled";
        wd.updatedAt = new Date().toISOString();
        wd.note = "Canceled by user";
        creditUser(data, auth.user!.id, wd.amount, "withdrawal_cancel", {
          status: "canceled",
          note: `Withdrawal #${wd.id} canceled — balance restored`,
          withdrawalId: wd.id,
          network: wd.network,
          address: wd.address,
        });
        const led = (data.walletLedger || []).find((e) => e.id === wd.ledgerId);
        if (led) {
          led.status = "canceled";
          led.updatedAt = new Date().toISOString();
        }
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Failed" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, message: "Withdrawal canceled. Balance restored." });
  }

  // Default: start a deposit watch
  const amount = Number(body.amount);
  const network = String(body.network || "") as CryptoAsset;
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return NextResponse.json({ error: "Enter a valid USDT amount." }, { status: 400 });
  }
  if (network !== "USDT_TRC20" && network !== "USDT_BEP20") {
    return NextResponse.json({ error: "Choose USDT TRC20 or USDT BEP20." }, { status: 400 });
  }
  let created: {
    id: number;
    expected: string;
    address: string;
    network: CryptoAsset;
    expiresAt: string;
  } | null = null;
  try {
    await updateStore((data) => {
      const wallet = resolveWallet(data, network);
      if (!wallet?.address) throw new Error("That escrow wallet is not ready yet.");
      if (!data.settings.cryptoWallets) data.settings.cryptoWallets = [];
      const slot = data.settings.cryptoWallets.find((w) => w.asset === network);
      if (slot) {
        if (!(slot.address || "").trim()) slot.address = wallet.address;
        slot.enabled = true;
      } else {
        data.settings.cryptoWallets.push({ ...wallet, enabled: true });
      }
      ensureWalletCollections(data);
      // Drop other-network pending watches so the user can freely switch TRC20 ↔ BEP20.
      for (const d of data.walletDeposits!) {
        if (
          d.userId === auth.user!.id &&
          d.status === "pending" &&
          d.network &&
          d.network !== network &&
          !d.txHash
        ) {
          d.status = "rejected";
          d.note = `Cancelled — switched to ${network === "USDT_BEP20" ? "BEP20" : "TRC20"}`;
        }
      }
      const micro = assignExpectedMicro(usdToMicro(amount), takenMicros(data));
      const now = Date.now();
      const expiresAt = new Date(now + 7 * 86_400_000).toISOString();
      const id = nextId(data);
      data.walletDeposits!.push({
        id,
        userId: auth.user!.id,
        amount: roundUsd(amount),
        note: `Watching ${network === "USDT_BEP20" ? "BEP20" : "TRC20"} — balance updates after confirmations`,
        status: "pending",
        createdAt: new Date(now).toISOString(),
        network,
        address: wallet.address,
        expectedMicro: micro.toString(),
        txHash: null,
        expiresAt,
        confirmations: 0,
        ledgerId: null,
      });
      created = {
        id,
        expected: microToUsd(micro),
        address: wallet.address,
        network,
        expiresAt,
      };
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 }
    );
  }
  // Kick a scan so a transfer already on-chain can clear quickly.
  try {
    await scanCryptoPayments({ force: true, lookbackMs: 48 * 60 * 60 * 1000 });
  } catch {
    /* user can refresh; cron / next GET will retry */
  }
  return NextResponse.json({
    ok: true,
    deposit: created,
    message:
      "Send USDT on the selected network. Your balance updates automatically after confirmations.",
  });
}
