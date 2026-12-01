import type { DealStatus } from "@/lib/types";
import type { MsgKey } from "@/lib/i18n/messages";

const STATUS_KEYS: Record<DealStatus, MsgKey> = {
  awaiting_payment: "deal.status.awaiting_payment",
  funds_held: "deal.status.funds_held",
  credentials_shared: "deal.status.credentials_shared",
  release_requested: "deal.status.release_requested",
  completed: "deal.status.completed",
  disputed: "deal.status.disputed",
  cancelled: "deal.status.cancelled",
  refunded: "deal.status.refunded",
};

export function dealStatusKey(status: DealStatus): MsgKey {
  return STATUS_KEYS[status] || "deal.status.completed";
}
