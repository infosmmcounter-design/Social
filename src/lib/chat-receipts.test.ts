import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buyerSeenAt, sellerMessageRead } from "./chat-receipts";

describe("chat-receipts", () => {
  it("reads buyer seen from user id or email keys", () => {
    assert.equal(buyerSeenAt(undefined, 1, "a@b.com"), 0);
    assert.equal(
      buyerSeenAt({ "u:9": "2024-01-01T00:00:00.000Z" }, 9, "a@b.com"),
      Date.parse("2024-01-01T00:00:00.000Z")
    );
    assert.equal(
      buyerSeenAt({ "e:a@b.com": "2024-02-01T00:00:00.000Z" }, null, "a@b.com"),
      Date.parse("2024-02-01T00:00:00.000Z")
    );
  });

  it("marks seller messages read only after buyer opens the room", () => {
    const seen = { "u:3": "2024-03-02T12:00:00.000Z" };
    assert.equal(
      sellerMessageRead("2024-03-02T11:00:00.000Z", seen, 3, "x@y.com"),
      true
    );
    assert.equal(
      sellerMessageRead("2024-03-02T13:00:00.000Z", seen, 3, "x@y.com"),
      false
    );
  });
});
