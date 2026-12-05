/**
 * Read receipts use the existing per-party `seen` map from the API/DB.
 * Keys are `u:<userId>` or `e:<email>` (see seenKey in chat-inbox).
 */

export function buyerSeenAt(
  seen: Record<string, string> | undefined,
  buyerId: number | null | undefined,
  buyerEmail: string | undefined
): number {
  if (!seen) return 0;
  const times: number[] = [];
  if (buyerId) {
    const t = Date.parse(seen[`u:${buyerId}`] || "");
    if (Number.isFinite(t)) times.push(t);
  }
  const mail = (buyerEmail || "").trim().toLowerCase();
  if (mail) {
    const t = Date.parse(seen[`e:${mail}`] || "");
    if (Number.isFinite(t)) times.push(t);
  }
  return times.length ? Math.max(...times) : 0;
}

/** Seller message is "Read" when the buyer last opened the room after it was sent. */
export function sellerMessageRead(
  createdAt: string,
  seen: Record<string, string> | undefined,
  buyerId: number | null | undefined,
  buyerEmail: string | undefined
): boolean {
  const msgTs = Date.parse(createdAt);
  if (!Number.isFinite(msgTs)) return false;
  return buyerSeenAt(seen, buyerId, buyerEmail) >= msgTs;
}
