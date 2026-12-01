import { NextResponse } from "next/server";
import {
  updateStore,
  readStore,
  setDealStatus,
  addSystemMessage,
  restoreOrderStock,
} from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { DealStatus } from "@/lib/types";
import { DEAL_STATUS_LABEL } from "@/lib/types";
import { creditUser, debitUser } from "@/lib/wallet/ledger";
import { pushNotification, notifyAdmins } from "@/lib/notifications";

const SELLER_ACTIONS: DealStatus[] = ["credentials_shared"];
const ADMIN_ACTIONS: DealStatus[] = [
  "funds_held",
  "credentials_shared",
  "release_requested",
  "completed",
  "disputed",
  "cancelled",
  "refunded",
];

function responseOverdue(order: {
  status: DealStatus;
  deliveryDueAt: string | null;
  sellerAcceptedAt?: string | null;
}): boolean {
  if (order.sellerAcceptedAt) return false;
  if (order.status !== "funds_held" && order.status !== "awaiting_payment") return false;
  if (!order.deliveryDueAt) return false;
  return Date.now() > new Date(order.deliveryDueAt).getTime();
}

function creditSellerPayout(
  data: Parameters<typeof creditUser>[0],
  order: {
    id: number;
    sellerId: number;
    price: number;
    fee: number;
    sellerPaidAt?: string | null;
    sellerPayoutApprovedAt?: string | null;
  }
) {
  if (order.sellerPaidAt) {
    throw new Error("Seller payout was already approved for this order.");
  }
  const sellerUser = data.users.find((u) => u.id === order.sellerId);
  if (!sellerUser) throw new Error("Seller account not found.");
  const credit = Math.round(Number(order.price || 0) * 100) / 100;
  if (credit <= 0) throw new Error("Nothing to pay out for this order.");
  creditUser(data, sellerUser.id, credit, "seller_payout", {
    note: `Deal #${order.id} payout (listing price)`,
    orderId: order.id,
  });
  const now = new Date().toISOString();
  order.sellerPaidAt = now;
  order.sellerPayoutApprovedAt = now;
  addSystemMessage(
    order as Parameters<typeof addSystemMessage>[0],
    `Admin approved seller payout. Seller wallet credited ${credit.toFixed(2)} USDT (listing price). Escrow fee ${Number(order.fee || 0).toFixed(2)} USDT stays with the platform. New balance ${Number(sellerUser.walletBalance).toFixed(2)} USDT.`
  );
  pushNotification(data, sellerUser.id, {
    kind: "seller_payout",
    title: "Payout approved",
    body: `Admin credited ${credit.toFixed(2)} USDT for deal #${order.id}.`,
    href: `/deal/${order.id}`,
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const status = body.status as DealStatus;
  const action = String(body.action || "");
  const note = String(body.note || "").trim();
  const guestEmail = String(body.email || "")
    .trim()
    .toLowerCase();

  const user = await getCurrentUser();

  try {
    await updateStore((data) => {
      const order = data.orders.find((o) => o.id === Number(id));
      if (!order) throw new Error("Order not found");

      const isAdmin = user?.role === "admin";
      const isBuyer =
        (!!user &&
          (order.buyerId === user.id ||
            order.buyerEmail.toLowerCase() === user.email.toLowerCase())) ||
        (!!guestEmail && guestEmail === order.buyerEmail.toLowerCase());
      const isSeller = !!user && order.sellerId === user.id;
      const seller = data.users.find((u) => u.id === order.sellerId);
      const adminAsSeller = !!isAdmin && !!seller?.dummy;

      const overdue = responseOverdue(order);

      if (action === "accept") {
        if (!(isSeller || adminAsSeller || isAdmin)) {
          throw new Error("You cannot set this status.");
        }
        if (order.sellerAcceptedAt) throw new Error("The seller already accepted this deal.");
        if (order.status !== "awaiting_payment" && order.status !== "funds_held") {
          throw new Error("This deal can no longer be accepted.");
        }
        order.sellerAcceptedAt = new Date().toISOString();
        addSystemMessage(
          order,
          order.status === "funds_held"
            ? "Seller accepted the deal. The deal has started. Mark it delivered when the work is finished. The buyer is notified then. There is no 24-hour delivery limit."
            : "Seller accepted the deal. It starts when the buyer payment is held in escrow."
        );
        if (order.buyerId) {
          pushNotification(data, order.buyerId, {
            kind: "deal_accepted",
            title: "Seller accepted",
            body: `Deal #${order.id} was accepted by the seller.`,
            href: `/deal/${order.id}`,
          });
        }
        return;
      }

      // Admin-only: credit seller wallet after the deal is already complete.
      if (action === "approve_payout") {
        if (!isAdmin) throw new Error("Only admin can approve seller payout.");
        if (order.status !== "completed") {
          throw new Error("Deal must be marked complete before approving seller payout.");
        }
        creditSellerPayout(data, order);
        return;
      }

      if (status === "credentials_shared") {
        if (order.status !== "funds_held") {
          throw new Error("Funds must be held in escrow before this is marked delivered to the buyer.");
        }
        if (!(isAdmin || isSeller || adminAsSeller)) {
          throw new Error("Only the seller or escrow can mark this delivered.");
        }
        if (!order.sellerAcceptedAt) {
          order.sellerAcceptedAt = new Date().toISOString();
        }
      }

      let allowed = false;
      if (isAdmin && ADMIN_ACTIONS.includes(status)) allowed = true;
      if (
        (isSeller || adminAsSeller) &&
        SELLER_ACTIONS.includes(status) &&
        order.status === "funds_held"
      ) {
        allowed = true;
      }
      if (isBuyer && status === "disputed") allowed = true;
      // Legacy: buyer used to request release; still allow → maps through to completed preference below.
      if (
        isBuyer &&
        status === "release_requested" &&
        order.status === "credentials_shared"
      ) {
        allowed = true;
      }
      // Buyer marks the deal complete immediately after delivery (no admin wait).
      if (
        isBuyer &&
        status === "completed" &&
        (order.status === "credentials_shared" || order.status === "release_requested")
      ) {
        allowed = true;
      }
      // Admin may force-complete after delivery (support ops). Does NOT credit seller.
      if (
        isAdmin &&
        status === "completed" &&
        order.status !== "release_requested" &&
        order.status !== "credentials_shared" &&
        order.status !== "completed" &&
        order.status !== "disputed"
      ) {
        throw new Error("Buyer confirm or delivered status is required before escrow completes the deal.");
      }
      if (
        isBuyer &&
        overdue &&
        (status === "refunded" || status === "cancelled")
      ) {
        allowed = true;
      }
      if (
        isBuyer &&
        status === "cancelled" &&
        order.status === "awaiting_payment"
      ) {
        allowed = true;
      }

      if (!allowed) throw new Error("You cannot set this status.");

      // Prefer completing the deal when buyer confirms receipt (no release_requested wait).
      let nextStatus: DealStatus = status;
      if (
        isBuyer &&
        !isAdmin &&
        status === "release_requested" &&
        order.status === "credentials_shared"
      ) {
        nextStatus = "completed";
      }

      const hours =
        order.deliveryWindowHours ||
        data.settings.deliveryWindowHours ||
        24;

      if (nextStatus === "funds_held" && order.status === "awaiting_payment") {
        order.deliveryWindowHours = hours;
        if (!order.deliveryDueAt) {
          order.deliveryDueAt = new Date(Date.now() + hours * 60 * 60_000).toISOString();
        }
      }
      if (
        (nextStatus === "release_requested" || nextStatus === "completed") &&
        !order.buyerConfirmedAt
      ) {
        order.buyerConfirmedAt = new Date().toISOString();
      }

      const labels: Partial<Record<DealStatus, string>> = {
        funds_held: order.sellerAcceptedAt
          ? "Payment confirmed. Funds held in escrow. The seller already accepted, so the deal has started."
          : `Payment confirmed. Funds held in escrow. The seller has ${hours} hours from the order to accept. If there is no response, the buyer can cancel.`,
        credentials_shared:
          "Delivered to the buyer. Buyer: open this deal and tap “I received it” to complete the deal. Seller payout stays pending until an admin approves it.",
        release_requested:
          "Buyer confirmed receipt. Deal is ready for completion; seller payout still needs admin approval.",
        completed:
          "Deal marked complete. Seller payout is pending admin approval in the admin panel — funds are not auto-credited.",
        disputed: "Dispute opened. Admin escrow moderator will review.",
        cancelled: overdue
          ? "Deal cancelled — the seller did not respond in time. Stock returned."
          : "Deal cancelled.",
        refunded: overdue
          ? "Refund claimed — the seller did not respond in time. Escrow will return funds; stock restored."
          : "Buyer refunded. Escrow closed.",
      };

      const previous = order.status;
      setDealStatus(
        order,
        nextStatus,
        note ||
          labels[nextStatus] ||
          `Status updated to ${DEAL_STATUS_LABEL[nextStatus]}.`
      );

      if (nextStatus === "completed" && previous !== "completed") {
        const sellerUser = data.users.find((u) => u.id === order.sellerId);
        if (sellerUser) {
          sellerUser.completedDeals = (sellerUser.completedDeals || 0) + 1;
        }
        // Intentionally do NOT credit seller here — admin must approve_payout.
        pushNotification(data, order.sellerId, {
          kind: "deal_completed",
          title: "Deal completed",
          body: `Deal #${order.id} is complete. Payout awaits admin approval.`,
          href: `/deal/${order.id}`,
        });
        if (order.buyerId) {
          pushNotification(data, order.buyerId, {
            kind: "deal_completed",
            title: "Deal completed",
            body: `You marked deal #${order.id} complete. You can leave a review.`,
            href: `/deal/${order.id}`,
          });
        }
        notifyAdmins(data, {
          kind: "payout_pending",
          title: "Seller payout pending",
          body: `Deal #${order.id} is complete. Review and approve seller payout.`,
          href: "/admin",
        });
      }

      if (
        (nextStatus === "refunded" || nextStatus === "cancelled") &&
        previous !== "refunded" &&
        previous !== "cancelled"
      ) {
        if (order.sellerPaidAt) {
          const sellerUser = data.users.find((u) => u.id === order.sellerId);
          const claw = Math.round(Number(order.price || 0) * 100) / 100;
          if (sellerUser && claw > 0) {
            const bal = Math.round(Number(sellerUser.walletBalance || 0) * 100) / 100;
            debitUser(data, sellerUser.id, Math.min(bal, claw), "admin_debit", {
              note: `Deal #${order.id} payout reversed (${nextStatus})`,
              orderId: order.id,
            });
            order.sellerPaidAt = null;
            order.sellerPayoutApprovedAt = null;
            addSystemMessage(
              order,
              `Seller payout reversed ${Math.min(bal, claw).toFixed(2)} USDT after ${nextStatus}.`
            );
          }
        }

        const heldBefore =
          previous === "funds_held" ||
          previous === "credentials_shared" ||
          previous === "release_requested" ||
          previous === "completed" ||
          previous === "disputed";
        const returnOk =
          !!order.buyerId &&
          !order.buyerRefundedAt &&
          heldBefore &&
          (order.coin === "Wallet balance" ||
            nextStatus === "refunded" ||
            (nextStatus === "cancelled" && isAdmin));
        if (returnOk) {
          const buyerUser = data.users.find((u) => u.id === order.buyerId);
          const back = Math.round(Number(order.total || 0) * 100) / 100;
          if (buyerUser && back > 0) {
            creditUser(data, buyerUser.id, back, "deal_refund", {
              status: "refunded",
              note: `Deal #${order.id} ${nextStatus === "refunded" ? "refund" : "return"} to wallet`,
              orderId: order.id,
            });
            order.buyerRefundedAt = new Date().toISOString();
            addSystemMessage(
              order,
              `Buyer wallet credited ${back.toFixed(2)} USDT (${nextStatus}). New balance ${Number(buyerUser.walletBalance).toFixed(2)} USDT.`
            );
            pushNotification(data, buyerUser.id, {
              kind: "refund",
              title: nextStatus === "refunded" ? "Refund credited" : "Funds returned",
              body: `${back.toFixed(2)} USDT credited to your wallet for deal #${order.id}.`,
              href: "/wallet",
            });
          }
        }
      }

      if (nextStatus === "funds_held" && !order.sellerAcceptedAt) {
        addSystemMessage(
          order,
          `Seller has ${hours} hours to respond and accept. If there is no response, the buyer can cancel this deal.`
        );
        pushNotification(data, order.sellerId, {
          kind: "new_order",
          title: "New paid order",
          body: `Funds held for deal #${order.id}. Accept to start.`,
          href: `/deal/${order.id}`,
        });
      }

      if (nextStatus === "credentials_shared") {
        order.deliveredAt = new Date().toISOString();
        const listing = data.listings.find((l) => l.id === order.listingId);
        if (listing) {
          order.handleRevealed = true;
          if (listing.privateHandle?.trim()) {
            addSystemMessage(
              order,
              `Private account handle/URL revealed: ${listing.privateHandle}`
            );
          } else {
            addSystemMessage(
              order,
              "Credentials stage opened. Seller can share the private handle/URL in this chat."
            );
          }
        }
        if (order.buyerId) {
          pushNotification(data, order.buyerId, {
            kind: "delivered",
            title: "Order delivered",
            body: `Seller marked deal #${order.id} delivered. Confirm receipt to complete.`,
            href: `/deal/${order.id}`,
          });
        }
      }

      if (nextStatus === "disputed") {
        notifyAdmins(data, {
          kind: "dispute",
          title: "Dispute opened",
          body: `Deal #${order.id} was disputed.`,
          href: "/admin",
        });
        pushNotification(data, order.sellerId, {
          kind: "dispute",
          title: "Dispute opened",
          body: `Buyer opened a dispute on deal #${order.id}.`,
          href: `/deal/${order.id}`,
        });
      }

      if (nextStatus === "cancelled" || nextStatus === "refunded") {
        restoreOrderStock(
          data,
          order,
          "Stock unit returned to listing (deal ended before delivery)."
        );
      }
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Update failed" },
      { status: 400 }
    );
  }

  const store = await readStore();
  return NextResponse.json({
    order: store.orders.find((o) => o.id === Number(id)),
  });
}
