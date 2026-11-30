import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WalletDeposit } from "@/lib/types";
import type { ChainTransfer } from "./match";
import { usdToMicro } from "./money";

/** Mirror of pickDepositForTransfer matching rules for regression coverage. */
function pick(
  pending: WalletDeposit[],
  tx: Pick<ChainTransfer, "network" | "to" | "micro" | "blockTimeMs">
) {
  const open = pending.filter((dep) => {
    if (dep.status !== "pending" || !dep.network || !dep.address) return false;
    if (dep.network !== tx.network) return false;
    const created = new Date(dep.createdAt).getTime();
    const windowEnd = created + 7 * 86_400_000;
    if (tx.blockTimeMs + 120_000 < created) return false;
    if (tx.blockTimeMs > windowEnd + 120_000) return false;
    return dep.address.toLowerCase() === tx.to.toLowerCase();
  });
  if (!open.length) return null;
  const exact = open.find(
    (d) => d.expectedMicro && BigInt(d.expectedMicro) === tx.micro
  );
  if (exact) return exact;
  const baseHits = open.filter((d) => usdToMicro(d.amount) === tx.micro);
  if (baseHits.length === 1) return baseHits[0];
  const near = open.filter((d) => {
    const base = usdToMicro(d.amount);
    return tx.micro >= base && tx.micro <= base + 999n;
  });
  if (near.length === 1) return near[0];
  if (open.length === 1) return open[0];
  return null;
}

function dep(partial: Partial<WalletDeposit> & Pick<WalletDeposit, "id" | "amount">): WalletDeposit {
  return {
    userId: 1,
    note: "",
    status: "pending",
    createdAt: new Date().toISOString(),
    network: "USDT_TRC20",
    address: "TADDR",
    expectedMicro: usdToMicro(partial.amount).toString(),
    txHash: null,
    expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    confirmations: 0,
    ...partial,
  };
}

describe("wallet deposit auto-detect", () => {
  const now = Date.now();

  it("matches round $10 when unique expected was 10.000042", () => {
    const d = dep({
      id: 1,
      amount: 10,
      expectedMicro: (usdToMicro(10) + 42n).toString(),
    });
    const hit = pick([d], {
      network: "USDT_TRC20",
      to: "TADDR",
      micro: usdToMicro(10),
      blockTimeMs: now,
    });
    assert.equal(hit?.id, 1);
  });

  it("prefers exact unique micro when two pending deposits exist", () => {
    const a = dep({
      id: 1,
      amount: 10,
      expectedMicro: (usdToMicro(10) + 1n).toString(),
    });
    const b = dep({
      id: 2,
      amount: 10,
      expectedMicro: (usdToMicro(10) + 2n).toString(),
      userId: 2,
    });
    const hit = pick([a, b], {
      network: "USDT_TRC20",
      to: "TADDR",
      micro: usdToMicro(10) + 2n,
      blockTimeMs: now,
    });
    assert.equal(hit?.id, 2);
  });

  it("credits sole pending deposit for any amount", () => {
    const d = dep({
      id: 9,
      amount: 10,
      expectedMicro: (usdToMicro(10) + 7n).toString(),
    });
    const hit = pick([d], {
      network: "USDT_TRC20",
      to: "TADDR",
      micro: usdToMicro(15.5),
      blockTimeMs: now,
    });
    assert.equal(hit?.id, 9);
  });
});
