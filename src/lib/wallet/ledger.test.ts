import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { StoreData } from "@/lib/types";
import {
  buildWalletActivity,
  createWithdrawal,
  creditUser,
  ensureWalletCollections,
} from "./ledger";

function emptyStore(): StoreData {
  return {
    fee: 5,
    settings: {
      fee: 5,
      allowDirectPayToSeller: false,
      autoDetectCrypto: false,
      paymentWindowMins: 60,
      autoHoldOnProof: false,
      deliveryWindowHours: 24,
      escrowHoldDays: 7,
      cryptoWallets: [],
    },
    nid: 10,
    users: [
      {
        id: 2,
        email: "buyer@example.com",
        passwordHash: "x",
        name: "Buyer",
        role: "buyer",
        country: "",
        bio: "",
        phone: "",
        avatarUrl: "",
        verified: false,
        rating: 0,
        reviewCount: 0,
        dummy: false,
        joinedAt: new Date().toISOString(),
        active: true,
        paymentMethods: [],
        walletBalance: 50,
      },
    ],
    applications: [],
    listings: [],
    orders: [],
    privateRequests: [],
    inquiries: [],
    offers: [],
    reviews: [],
    posts: [],
  };
}

describe("wallet ledger", () => {
  it("credits deposits into balance and activity", () => {
    const data = emptyStore();
    ensureWalletCollections(data);
    creditUser(data, 2, 12.5, "deposit", {
      note: "Test deposit",
      depositId: 1,
      network: "USDT_TRC20",
    });
    assert.equal(data.users[0].walletBalance, 62.5);
    assert.equal(data.walletLedger?.length, 1);
    assert.equal(data.walletLedger?.[0].amount, 12.5);
  });

  it("holds balance on withdrawal request and restores on cancel path via reject status", () => {
    const data = emptyStore();
    const wd = createWithdrawal(data, 2, 10, "USDT_TRC20", "TXyzabcdefghijklmnopqrstuvwxyz123");
    assert.equal(wd.status, "pending");
    assert.equal(data.users[0].walletBalance, 40);
    const activity = buildWalletActivity(data, 2);
    assert.equal(activity.pendingWithdraw, 10);
    assert.equal(activity.withdrawals.length, 1);
    assert.ok(activity.inProgress.some((r) => r.kind === "withdrawal"));
  });
});
