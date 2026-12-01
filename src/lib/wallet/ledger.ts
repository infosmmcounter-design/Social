import { nextId } from "@/lib/db";
import type {
  StoreData,
  WalletEntryKind,
  WalletEntryStatus,
  WalletLedgerEntry,
  WalletWithdrawal,
} from "@/lib/types";

export function ensureWalletCollections(data: StoreData) {
  if (!data.walletDeposits) data.walletDeposits = [];
  if (!data.walletWithdrawals) data.walletWithdrawals = [];
  if (!data.walletLedger) data.walletLedger = [];
}

export function roundUsd(n: number) {
  return Math.round(Number(n || 0) * 100) / 100;
}

export function creditUser(
  data: StoreData,
  userId: number,
  amount: number,
  kind: WalletEntryKind,
  opts: {
    status?: WalletEntryStatus;
    note: string;
    orderId?: number | null;
    depositId?: number | null;
    withdrawalId?: number | null;
    network?: WalletLedgerEntry["network"];
    txHash?: string | null;
    address?: string;
  }
) {
  ensureWalletCollections(data);
  const user = data.users.find((u) => u.id === userId);
  if (!user) throw new Error("User not found");
  const delta = roundUsd(amount);
  if (!delta) return null;
  user.walletBalance = roundUsd(Number(user.walletBalance || 0) + delta);
  const entry: WalletLedgerEntry = {
    id: nextId(data),
    userId,
    kind,
    status: opts.status || "completed",
    amount: delta,
    balanceAfter: roundUsd(Number(user.walletBalance || 0)),
    note: opts.note,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    orderId: opts.orderId ?? null,
    depositId: opts.depositId ?? null,
    withdrawalId: opts.withdrawalId ?? null,
    network: opts.network,
    txHash: opts.txHash ?? null,
    address: opts.address,
  };
  data.walletLedger!.unshift(entry);
  return entry;
}

export function debitUser(
  data: StoreData,
  userId: number,
  amount: number,
  kind: WalletEntryKind,
  opts: {
    status?: WalletEntryStatus;
    note: string;
    orderId?: number | null;
    depositId?: number | null;
    withdrawalId?: number | null;
    network?: WalletLedgerEntry["network"];
    txHash?: string | null;
    address?: string;
  }
) {
  return creditUser(data, userId, -Math.abs(amount), kind, opts);
}

/** Build a marketplace-style activity feed for one user (ledger + live rows). */
export function buildWalletActivity(data: StoreData, userId: number) {
  ensureWalletCollections(data);
  const ledger = (data.walletLedger || [])
    .filter((e) => e.userId === userId)
    .slice()
    .sort((a, b) => b.id - a.id);

  const deposits = (data.walletDeposits || [])
    .filter((d) => d.userId === userId)
    .slice()
    .sort((a, b) => b.id - a.id);

  const withdrawals = (data.walletWithdrawals || [])
    .filter((w) => w.userId === userId)
    .slice()
    .sort((a, b) => b.id - a.id);

  const orders = data.orders.filter(
    (o) =>
      o.buyerId === userId ||
      o.sellerId === userId ||
      false
  );

  const inProgress = [
    ...deposits
      .filter((d) => d.status === "pending")
      .map((d) => ({
        id: `dep-${d.id}`,
        kind: "deposit" as const,
        title: d.txHash ? "Deposit confirming" : "Deposit watching",
        amount: d.amount,
        status: d.txHash ? "confirming" : "pending",
        createdAt: d.createdAt,
        meta: d.network || "",
        refId: d.id,
      })),
    ...withdrawals
      .filter((w) => w.status === "pending" || w.status === "processing")
      .map((w) => ({
        id: `wd-${w.id}`,
        kind: "withdrawal" as const,
        title: w.status === "processing" ? "Withdrawal processing" : "Withdrawal requested",
        amount: -Math.abs(w.amount),
        status: w.status,
        createdAt: w.createdAt,
        meta: w.network,
        refId: w.id,
      })),
    ...orders
      .filter(
        (o) =>
          o.buyerId === userId &&
          o.coin === "Wallet balance" &&
          !o.buyerRefundedAt &&
          ["funds_held", "credentials_shared", "release_requested", "disputed"].includes(
            o.status
          )
      )
      .map((o) => ({
        id: `hold-${o.id}`,
        kind: "deal_hold" as const,
        title: `Escrow hold · deal #${o.id}`,
        amount: -Math.abs(o.total),
        status: "in_escrow",
        createdAt: o.createdAt,
        meta: o.title,
        refId: o.id,
      })),
    ...orders
      .filter(
        (o) =>
          o.sellerId === userId &&
          !o.sellerPaidAt &&
          ["funds_held", "credentials_shared", "release_requested", "completed"].includes(
            o.status
          )
      )
      .map((o) => ({
        id: `earn-${o.id}`,
        kind: "seller_pending" as const,
        title:
          o.status === "completed"
            ? `Awaiting admin payout · deal #${o.id}`
            : `Pending payout · deal #${o.id}`,
        amount: Math.abs(o.price),
        status: "pending_payout",
        createdAt: o.createdAt,
        meta: o.title,
        refId: o.id,
      })),
  ].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  const user = data.users.find((u) => u.id === userId);
  const balance = roundUsd(Number(user?.walletBalance || 0));
  const pendingWithdraw = roundUsd(
    withdrawals
      .filter((w) => w.status === "pending" || w.status === "processing")
      .reduce((s, w) => s + Math.abs(w.amount), 0)
  );
  const pendingDeposit = roundUsd(
    deposits.filter((d) => d.status === "pending").reduce((s, d) => s + d.amount, 0)
  );

  return {
    balance,
    pendingWithdraw,
    pendingDeposit,
    available: balance,
    deposits,
    withdrawals,
    ledger,
    inProgress,
    refunds: ledger.filter(
      (e) => e.kind === "deal_refund" || e.status === "refunded"
    ),
    canceled: [
      ...withdrawals.filter((w) => w.status === "canceled" || w.status === "rejected"),
      ...deposits.filter((d) => d.status === "rejected"),
    ],
  };
}

export function createWithdrawal(
  data: StoreData,
  userId: number,
  amount: number,
  network: WalletWithdrawal["network"],
  address: string
): WalletWithdrawal {
  ensureWalletCollections(data);
  const due = roundUsd(amount);
  if (due < 1) throw new Error("Minimum withdrawal is 1 USDT.");
  if (due > 100000) throw new Error("Enter a valid withdrawal amount.");
  if (network !== "USDT_TRC20" && network !== "USDT_BEP20") {
    throw new Error("Choose USDT TRC20 or USDT BEP20.");
  }
  const addr = String(address || "").trim();
  if (addr.length < 20) throw new Error("Enter a valid receiving address.");
  const user = data.users.find((u) => u.id === userId);
  if (!user) throw new Error("User not found");
  const bal = roundUsd(Number(user.walletBalance || 0));
  if (bal < due) throw new Error("Not enough wallet balance.");

  const id = nextId(data);
  const now = new Date().toISOString();
  const entry = debitUser(data, userId, due, "withdrawal", {
    status: "pending",
    note: `Withdrawal requested · ${network === "USDT_BEP20" ? "BEP20" : "TRC20"}`,
    withdrawalId: id,
    network,
    address: addr,
  });
  const row: WalletWithdrawal = {
    id,
    userId,
    amount: due,
    network,
    address: addr,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    paidAt: null,
    txHash: null,
    note: "Awaiting escrow payout",
    ledgerId: entry?.id,
  };
  data.walletWithdrawals!.unshift(row);
  return row;
}
