"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { money } from "@/lib/constants";
import { type DealStatus } from "@/lib/types";
import { dealStatusKey } from "@/lib/i18n/deal-status";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LanguageProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { CryptoCheckout } from "@/components/CryptoCheckout";
import { ChatBubble } from "@/components/ChatBubble";
import { sellerMessageRead } from "@/lib/chat-receipts";

type Order = {
  id: number;
  title: string;
  status: DealStatus;
  total: number;
  price: number;
  fee: number;
  coin: string;
  paymentInstructions: string;
  paymentProof: string;
  buyerMarkedPaid?: boolean;
  paymentDueAt?: string | null;
  paymentWindowMins?: number;
  deliveryDueAt?: string | null;
  deliveryWindowHours?: number;
  sellerAcceptedAt?: string | null;
  buyerConfirmedAt?: string | null;
  deliveredAt?: string | null;
  buyerName: string;
  buyerEmail: string;
  det: string;
  qty?: number;
  handleRevealed: boolean;
  privateHandle: string | null;
  msgs: { id: number; from: string; text: string; createdAt: string }[];
  seen?: Record<string, string>;
  sellerId: number;
  buyerId: number | null;
  payStatus?: string | null;
  payTxHash?: string | null;
  sellerPaidAt?: string | null;
};

function formatRemain(ms: number) {
  if (ms <= 0) return "00:00:00";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0)
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function DealInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const emailQ = search.get("email") || "";
  const { user } = useAuth();
  const { t, locale } = useLang();
  const [order, setOrder] = useState<Order | null>(null);
  const [seller, setSeller] = useState<{
    name: string;
    dummy?: boolean;
    verified?: boolean;
  } | null>(null);
  const [text, setText] = useState("");
  const [asRole, setAsRole] = useState<"admin" | "seller">("admin");
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState("");
  const [sellerReview, setSellerReview] = useState("");
  const [sellerStars, setSellerStars] = useState(5);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [now, setNow] = useState(Date.now());
  const [serviceDeal, setServiceDeal] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [payMode, setPayMode] = useState<"pick" | "wallet" | "crypto">("pick");
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletBal, setWalletBal] = useState<number | null>(null);
  const [priceDraft, setPriceDraft] = useState("");
  const [priceBusy, setPriceBusy] = useState(false);
  const [reviewedSeller, setReviewedSeller] = useState(false);
  const [reviewedBuyer, setReviewedBuyer] = useState(false);
  const seenFor = useRef(0);

  const load = useCallback(async () => {
    const q = emailQ ? `&email=${encodeURIComponent(emailQ)}` : "";
    const d = await api<{
      order: Order;
      seller: { name: string; dummy?: boolean; verified?: boolean } | null;
      wallets: { asset: string; network: string; address: string }[];
      listing?: { cat?: string; listingType?: string; isFreelance?: boolean } | null;
    }>(`/api/orders?id=${id}${q}`);
    setOrder(d.order);
    setSeller(d.seller);
    const listing = d.listing;
    setServiceDeal(
      !!(
        listing &&
        (listing.listingType === "service" ||
          listing.cat === "freelance" ||
          listing.isFreelance)
      )
    );
  }, [id, emailQ]);

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : "Failed"));
  }, [load]);

  useEffect(() => {
    if (!user) {
      setWalletBal(null);
      return;
    }
    api<{ balance: number }>("/api/wallet")
      .then((d) => setWalletBal(Number(d.balance || 0)))
      .catch(() => setWalletBal(null));
  }, [user, order?.id, order?.status]);

  useEffect(() => {
    if (!order || seenFor.current === order.id) return;
    seenFor.current = order.id;
    api("/api/chats/seen", {
      method: "POST",
      json: { source: "deal", id: order.id, email: emailQ || order.buyerEmail },
    }).catch(() => undefined);
  }, [order, emailQ]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      load().catch(() => undefined);
    }, 4000);
    return () => clearInterval(t);
  }, [load]);

  const isBuyer =
    !!order &&
    ((user &&
      (user.id === order.buyerId ||
        user.email.toLowerCase() === order.buyerEmail.toLowerCase())) ||
      (!!emailQ &&
        emailQ.toLowerCase() === order.buyerEmail.toLowerCase()));
  const isSeller = !!user && !!order && user.id === order.sellerId;
  const isAdmin = user?.role === "admin";
  const adminAsDummy = isAdmin && seller?.dummy;
  // Role-gated actions: never show buyer-only UI to the seller on this deal.
  const buyerOnly = !!isBuyer && !isSeller;
  const sellerOnly = !!(isSeller || adminAsDummy) && !isBuyer;

  const responseRemainMs = useMemo(() => {
    if (!order?.deliveryDueAt) return 0;
    return new Date(order.deliveryDueAt).getTime() - now;
  }, [order?.deliveryDueAt, now]);

  const waitingForSeller =
    !!order &&
    !order.sellerAcceptedAt &&
    (order.status === "awaiting_payment" || order.status === "funds_held");
  const responseOverdue = waitingForSeller && !!order?.deliveryDueAt && responseRemainMs <= 0;
  const dealStarted = !!order?.sellerAcceptedAt && order.status === "funds_held";

  async function savePrice(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setPriceBusy(true);
    try {
      await api(`/api/orders/${id}/price`, {
        method: "POST",
        json: { price: Number(priceDraft) },
      });
      setPriceDraft("");
      setMsg("Price updated. The buyer sees the new total.");
      setShowPay(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not update price");
    } finally {
      setPriceBusy(false);
    }
  }

  async function setStatus(status: DealStatus, action?: string) {
    setErr("");
    try {
      await api(`/api/orders/${id}/status`, {
        method: "POST",
        json: { status, action, email: emailQ || order?.buyerEmail },
      });
      await load();
      setMsg(action === "accept" ? "Seller accepted the deal." : `Status → ${t(dealStatusKey(status))}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function send() {
    if (!text.trim()) return;
    setErr("");
    try {
      await api(`/api/orders/${id}/messages`, {
        method: "POST",
        json: {
          text,
          asRole: isAdmin ? asRole : undefined,
          email: emailQ || order?.buyerEmail,
        },
      });
      setText("");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function postReview(about: "seller" | "buyer") {
    setErr("");
    try {
      await api("/api/reviews", {
        method: "POST",
        json: {
          orderId: order!.id,
          stars: about === "seller" ? stars : sellerStars,
          text: about === "seller" ? review : sellerReview,
          about,
          locale,
          email: emailQ || order?.buyerEmail,
        },
      });
      setMsg(
        about === "seller"
          ? "Public seller review posted in your selected language."
          : "Buyer review posted."
      );
      if (about === "seller") {
        setReview("");
        setReviewedSeller(true);
      } else {
        setSellerReview("");
        setReviewedBuyer(true);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function payFromWallet() {
    setErr("");
    setWalletBusy(true);
    try {
      await api(`/api/orders/${id}/payment`, {
        method: "POST",
        json: { payWith: "wallet", email: emailQ || order?.buyerEmail },
      });
      setMsg("Paid from wallet. Funds are held in escrow.");
      setPayMode("pick");
      setShowPay(false);
      await load();
      if (user) {
        const d = await api<{ balance: number }>("/api/wallet");
        setWalletBal(Number(d.balance || 0));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not pay from wallet");
    } finally {
      setWalletBusy(false);
    }
  }

  if (!order) {
    return (
      <section className="sec">
        <p className={err ? "err" : "mut"}>{err || "Loading deal…"}</p>
        {err ? (
          <Link className="btn" href="/deals">
            Back to deals
          </Link>
        ) : null}
      </section>
    );
  }

  const sellerName = seller?.name || "Seller";
  const partyName = (from: string) => {
    if (from === "seller") return sellerName;
    if (from === "admin" || from === "escrow" || from === "system") {
      return "SocialsFlip Escrow";
    }
    if (from === "buyer") return order.buyerName || "Buyer";
    return from;
  };
  const partyRole = (from: string) => {
    if (from === "seller") return "Seller";
    if (from === "buyer") return "Buyer";
    if (from === "admin" || from === "escrow" || from === "system") {
      return "Protected";
    }
    return undefined;
  };

  const steps: DealStatus[] = [
    "awaiting_payment",
    "funds_held",
    "credentials_shared",
    "release_requested",
    "completed",
  ];

  return (
    <section className="sec">
      <Link className="mut sm" href="/orders">
        ← Orders
      </Link>
      <h1 style={{ fontSize: "1.7rem", marginTop: 8 }}>
        Deal #{order.id}: {order.title}
      </h1>
      <p className="sm mut">
        Status: <b>{t(dealStatusKey(order.status))}</b> · Qty {order.qty || 1} ·{" "}
        {order.coin}
      </p>
      <div className="hl-card deal-hold">
        <p className="crypto-kicker">
          Escrow fee
          {order.price > 0 ? ` ${Math.round((order.fee / order.price) * 100)}%` : ""}
        </p>
        <div className="sum">
          <div>
            <span>Listing price</span>
            <span>{money(order.price)}</span>
          </div>
          <div>
            <span>Escrow fee</span>
            <span>{money(order.fee)}</span>
          </div>
          <div className="t">
            <span>Pay this total</span>
            <span>{money(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="steps">
        {steps.map((s) => (
          <span key={s} className={order.status === s ? "on" : ""}>
            {t(dealStatusKey(s))}
          </span>
        ))}
        {order.status === "disputed" ? (
          <span className="on">{t(dealStatusKey("disputed"))}</span>
        ) : null}
      </div>

      {err ? <p className="err">{err}</p> : null}
      {msg ? <p className="okmsg">{msg}</p> : null}

      {(isSeller || adminAsDummy) &&
      (order.buyerMarkedPaid || order.paymentProof) &&
      order.status === "awaiting_payment" ? (
        <div className="seller-alert">
          Buyer says payment is done
          {order.paymentProof ? ` — TX: ${order.paymentProof}` : ""}. Waiting for
          escrow confirmation.
        </div>
      ) : null}

      {waitingForSeller ? (
        <div className={`deal-hero ${responseOverdue ? "expired" : ""}`}>
          <p className="crypto-kicker">Next step</p>
          <h2 style={{ margin: "4px 0 8px", fontSize: "1.25rem" }}>
            {responseOverdue
              ? `Seller did not respond within ${order.deliveryWindowHours || 24} hours`
              : `Seller has ${order.deliveryWindowHours || 24} hours to respond`}
          </h2>
          <p className="sm">
            This is a response window, not a delivery limit. Freelance work can take longer.
            If the seller does not accept, this deal can be cancelled.
          </p>
          <span className="clock" aria-live="polite">
            {responseOverdue ? "00:00:00" : formatRemain(responseRemainMs)}
          </span>
          {(isSeller || adminAsDummy || isAdmin) ? (
            <button className="btn" type="button" style={{ marginTop: 10 }} onClick={() => setStatus(order.status, "accept")}>
              Accept deal
            </button>
          ) : null}
          {isBuyer && responseOverdue ? (
            <div className="row" style={{ width: "100%", marginTop: 8 }}>
              {order.status === "funds_held" ? (
                <button className="btn s d" type="button" onClick={() => setStatus("refunded")}>
                  {t("deal.claimRefund")}
                </button>
              ) : null}
              <button className="btn s o" type="button" onClick={() => setStatus("cancelled")}>
                {t("deal.cancel")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {order.sellerAcceptedAt && order.status === "awaiting_payment" ? (
        <div className="hl-card deal-hold">
          Seller accepted. The deal starts after the buyer payment is in escrow.
        </div>
      ) : null}

      {dealStarted ? (
        <div className="hl-card deal-hold">
          Deal started. The seller marks it delivered when the work is finished, then the buyer is notified.
        </div>
      ) : null}

      {order.status === "credentials_shared" ? (
        <div className="hl-card deal-hold">
          Seller marked this delivered successfully. The buyer can confirm receipt.
        </div>
      ) : null}

      {order.status === "release_requested" ? (
        <div className="hl-card deal-hold">
          Buyer confirmed receipt. Complete the deal, then an admin approves the seller payout.
        </div>
      ) : null}

      {order.status === "completed" && !order.sellerPaidAt ? (
        <div className="hl-card deal-hold">{t("deal.completePayoutPending")}</div>
      ) : null}

      {order.status === "completed" && order.sellerPaidAt ? (
        <div className="hl-card deal-hold">{t("deal.completePayoutDone")}</div>
      ) : null}

      {(isSeller || isAdmin) && order.status === "awaiting_payment" && !order.payTxHash ? (
        <form className="card hl-card price-live" onSubmit={savePrice}>
          <h3 style={{ marginTop: 0 }}>Update price</h3>
          <p className="sm mut">
            Current price {money(order.price)}. Change it while you talk with the buyer. The escrow fee and payment amount update immediately.
          </p>
          <label>New price before the escrow fee</label>
          <input
            type="number"
            min="1"
            step="0.01"
            value={priceDraft}
            onChange={(e) => setPriceDraft(e.target.value)}
            placeholder={String(order.price)}
            required
          />
          <button className="btn" type="submit" disabled={priceBusy} style={{ marginTop: 10 }}>
            {priceBusy ? "…" : "Update price live"}
          </button>
        </form>
      ) : null}

      {order.coin === "Wallet balance" ||
      (order.status !== "awaiting_payment" &&
        ["funds_held", "credentials_shared", "release_requested", "completed"].includes(
          order.status
        )) ? (
        <div className="card f">
          <h3>{t("deal.escrowPay")}</h3>
          <p className="okmsg">
            {order.coin === "Wallet balance"
              ? order.paymentInstructions
              : "Payment confirmed. Funds are held in escrow."}
          </p>
        </div>
      ) : null}

      {order.status === "awaiting_payment" && order.coin !== "Wallet balance" && buyerOnly ? (
        <div className="card hl-card pay-ready">
          <h3 style={{ marginTop: 0 }}>Make Payment</h3>
          <p className="sm">
            Choose how to pay {money(order.total)}. Wallet pays instantly. Crypto shows the escrow address with no countdown.
          </p>
          {payMode === "pick" &&
          !showPay &&
          order.payStatus !== "detected" &&
          order.payStatus !== "confirming" &&
          order.payStatus !== "paid" ? (
            <div className="pay-choice">
              <button
                type="button"
                className="pay-choice-card wallet"
                disabled={
                  walletBusy ||
                  !user ||
                  walletBal === null ||
                  walletBal < order.total
                }
                onClick={() => setPayMode("wallet")}
              >
                <b>Pay from wallet</b>
                <span>
                  {!user
                    ? "Log in to use balance"
                    : walletBal === null
                      ? "Loading balance…"
                      : walletBal < order.total
                        ? `Need ${money(order.total)} · you have ${money(walletBal)}`
                        : `Balance ${money(walletBal)}`}
                </span>
              </button>
              <button
                type="button"
                className="pay-choice-card crypto"
                onClick={() => {
                  setPayMode("crypto");
                  setShowPay(true);
                }}
              >
                <b>Pay with crypto</b>
                <span>USDT TRC20 or BEP20 · no timer</span>
              </button>
            </div>
          ) : null}
          {payMode === "wallet" ? (
            <div className="pay-wallet-confirm">
              <p className="sm">
                Debit {money(order.total)} from your wallet
                {walletBal !== null ? ` (now ${money(walletBal)})` : ""}. No crypto address needed.
              </p>
              <div className="row">
                <button
                  className="btn buy-go"
                  type="button"
                  disabled={walletBusy}
                  onClick={() => payFromWallet()}
                >
                  {walletBusy ? "…" : `Pay ${money(order.total)} from wallet`}
                </button>
                <button
                  className="btn s o"
                  type="button"
                  disabled={walletBusy}
                  onClick={() => setPayMode("pick")}
                >
                  Back
                </button>
              </div>
            </div>
          ) : null}
          {payMode === "crypto" ||
          showPay ||
          order.payStatus === "detected" ||
          order.payStatus === "confirming" ||
          order.payStatus === "paid" ? (
            <>
              {payMode === "crypto" ? (
                <button
                  className="btn s o"
                  type="button"
                  style={{ marginBottom: 10 }}
                  onClick={() => {
                    setPayMode("pick");
                    setShowPay(false);
                  }}
                >
                  ← Payment options
                </button>
              ) : null}
              <CryptoCheckout
                orderId={order.id}
                email={emailQ || order.buyerEmail}
                isBuyer
                total={order.total}
              />
            </>
          ) : null}
        </div>
      ) : null}

      {order.status === "awaiting_payment" &&
      order.coin !== "Wallet balance" &&
      (isSeller || isAdmin) &&
      !buyerOnly ? (
        <div className="card f">
          <h3>Waiting for buyer payment</h3>
          <p className="sm mut">
            The buyer chooses wallet balance or crypto. Sellers do not send or receive payment details here.
          </p>
        </div>
      ) : null}

      <div className="note sm">
        <b>Buyer:</b> {order.buyerName} ({order.buyerEmail}) · <b>Seller:</b>{" "}
        {seller?.name}
        {isAdmin && seller?.dummy ? " (dummy — admin can reply)" : ""}
        <br />
        <b>
          {serviceDeal
            ? "Required info from the seller:"
            : "Email to transfer ownership:"}
        </b>{" "}
        {order.det}
        {order.handleRevealed && order.privateHandle ? (
          <>
            <br />
            <b>Private handle:</b> {order.privateHandle}
          </>
        ) : order.handleRevealed ? (
          <>
            <br />
            <b>Private handle:</b> Share in chat if not set on listing
          </>
        ) : (
          <>
            <br />
            <b>Private handle:</b> {t("listing.privateHidden")}
          </>
        )}
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        {isAdmin ? (
          <>
            <button
              className="btn s"
              disabled={order.status !== "awaiting_payment"}
              onClick={() => setStatus("funds_held")}
            >
              Confirm payment / Hold funds
            </button>
            <button
              className="btn s g"
              disabled={order.status !== "release_requested"}
              onClick={() => setStatus("completed")}
            >
              Deal complete
            </button>
            <button className="btn s d" onClick={() => setStatus("disputed")}>
              Mark disputed
            </button>
            <button className="btn s o" onClick={() => setStatus("cancelled")}>
              Cancel deal
            </button>
            <button className="btn s o" onClick={() => setStatus("refunded")}>
              Refund buyer
            </button>
          </>
        ) : null}
        {(isSeller || adminAsDummy || isAdmin) && order.status === "funds_held" ? (
          <button
            className="btn buy-go"
            type="button"
            onClick={() => setStatus("credentials_shared")}
          >
            {serviceDeal ? "Delivered to buyer" : "Delivered to buyer"}
          </button>
        ) : null}
        {isBuyer && (
          <>
            {order.status === "awaiting_payment" ? (
              <button
                className="btn s o"
                type="button"
                onClick={() => setStatus("cancelled")}
              >
                {t("deal.cancel")}
              </button>
            ) : null}
            <button
              className="btn s d"
              disabled={
                ![
                  "awaiting_payment",
                  "funds_held",
                  "credentials_shared",
                  "release_requested",
                ].includes(order.status)
              }
              onClick={() => setStatus("disputed")}
            >
              Open dispute
            </button>
          </>
        )}
      </div>

      {isBuyer &&
      (order.status === "credentials_shared" || order.status === "release_requested") ? (
        <div className="receive-card">
          <h3 style={{ marginTop: 0 }}>{t("deal.deliveredTitle")}</h3>
          <p className="sm">{t("deal.deliveredHint")}</p>
          <button className="btn buy-go" type="button" onClick={() => setStatus("completed")}>
            {t("deal.iReceivedIt")}
          </button>
        </div>
      ) : null}

      <h2>{t("deal.chat")}</h2>
      <div className="chat chat-thread deal-chat-thread" role="log">
        {order.msgs.map((m) => (
          <ChatBubble
            key={m.id}
            from={m.from}
            text={m.text}
            createdAt={m.createdAt}
            name={partyName(m.from)}
            roleLabel={partyRole(m.from)}
            read={
              m.from === "seller"
                ? sellerMessageRead(
                    m.createdAt,
                    order.seen,
                    order.buyerId,
                    order.buyerEmail
                  )
                : undefined
            }
          />
        ))}
      </div>
      <div className="row deal-compose chat-room-compose" style={{ marginTop: 8 }}>
        {isAdmin ? (
          <select
            value={asRole}
            onChange={(e) => setAsRole(e.target.value as "admin" | "seller")}
            style={{ width: "auto" }}
          >
            <option value="admin">{t("deal.asEscrow")}</option>
            <option value="seller">As {sellerName}</option>
          </select>
        ) : null}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message to buyer, seller and escrow"
          aria-label="Message"
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
        />
        <button className="btn buy-go chat-send" onClick={send}>
          {t("deal.send")}
        </button>
      </div>

      {(order.status === "completed" || order.status === "release_requested") &&
      buyerOnly &&
      !reviewedSeller ? (
        <div className="card f" style={{ marginTop: 16 }}>
          <h3>{t("reviews.reviewSeller")}</h3>
          <p className="sm mut">{t("reviews.publicNote")}</p>
          <label>{t("reviews.rating")}</label>
          <select
            value={stars}
            onChange={(e) => setStars(Number(e.target.value))}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
          <label>{t("reviews.yourReview")}</label>
          <textarea
            rows={3}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder={t("reviews.writeInYourLang")}
            lang={locale}
          />
          <div style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => postReview("seller")}>
              {t("reviews.post")}
            </button>
          </div>
        </div>
      ) : null}

      {(order.status === "completed" || order.status === "release_requested") &&
      sellerOnly &&
      !reviewedBuyer ? (
        <div className="card f" style={{ marginTop: 16 }}>
          <h3>Review the buyer</h3>
          <label>Rating</label>
          <select
            value={sellerStars}
            onChange={(e) => setSellerStars(Number(e.target.value))}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} stars
              </option>
            ))}
          </select>
          <label>Your review</label>
          <textarea
            rows={3}
            value={sellerReview}
            onChange={(e) => setSellerReview(e.target.value)}
          />
          <div style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => postReview("buyer")}>
              Post buyer review
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function DealFallback() {
  const { t } = useLang();
  return <p className="sec mut">{t("common.loading")}</p>;
}

export default function DealPage() {
  return (
    <Suspense fallback={<DealFallback />}>
      <DealInner />
    </Suspense>
  );
}
