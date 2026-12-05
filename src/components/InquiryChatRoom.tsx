"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { StartEscrowChat } from "@/components/StartEscrowChat";
import { VerifiedTick } from "@/components/VerifiedTick";
import { ChatBubble } from "@/components/ChatBubble";
import { sellerMessageRead } from "@/lib/chat-receipts";
import { money } from "@/lib/constants";

type Msg = { id: number; from: string; text: string; createdAt: string };

type Inquiry = {
  id: number;
  kind?: "seller" | "escrow";
  subject: string;
  buyerName: string;
  buyerEmail: string;
  buyerId?: number | null;
  sellerId: number;
  listingId: number | null;
  status: string;
  msgs: Msg[];
  seen?: Record<string, string>;
};

type Props = {
  id: string | number;
  emailQ?: string;
  /** When embedded in /chats split view, show a back control that returns to the list. */
  backHref?: string;
  embedded?: boolean;
};

export function InquiryChatRoom({
  id,
  emailQ = "",
  backHref = "/chats",
  embedded = false,
}: Props) {
  const { user } = useAuth();
  const [inquiry, setInquiry] = useState<Inquiry | null>(null);
  const [seller, setSeller] = useState<{
    id: number;
    name: string;
    verified?: boolean;
    official?: boolean;
    dummy?: boolean;
    avatarUrl?: string;
  } | null>(null);
  const [listing, setListing] = useState<{
    id: number;
    title: string;
    price: number;
  } | null>(null);
  const [text, setText] = useState("");
  const [asRole, setAsRole] = useState<"admin" | "seller">("admin");
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const seenFor = useRef(0);

  const numericId = Number(id);
  const missingId = !Number.isFinite(numericId) || numericId <= 0;

  const load = useCallback(async () => {
    if (!Number.isFinite(Number(id)) || Number(id) <= 0) {
      setErr("Chat not found");
      return;
    }
    const q = emailQ ? `&email=${encodeURIComponent(emailQ)}` : "";
    const d = await api<{
      inquiry: Inquiry;
      seller: NonNullable<typeof seller> | null;
      listing: NonNullable<typeof listing> | null;
    }>(`/api/inquiries?id=${id}${q}`);
    setInquiry(d.inquiry);
    setSeller(d.seller);
    setListing(d.listing);
    setErr("");
  }, [id, emailQ]);

  useEffect(() => {
    if (missingId) {
      setErr("Chat not found");
      return;
    }
    load().catch((e) => setErr(e instanceof Error ? e.message : "Failed"));
  }, [load, missingId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [inquiry?.msgs.length]);

  useEffect(() => {
    if (!inquiry || seenFor.current === inquiry.id) return;
    seenFor.current = inquiry.id;
    const mail = emailQ || inquiry.buyerEmail;
    api("/api/chats/seen", {
      method: "POST",
      json: { source: "inquiry", id: inquiry.id, email: mail },
    }).catch(() => undefined);
  }, [inquiry, emailQ]);

  useEffect(() => {
    if (missingId) return;
    const t = setInterval(() => load().catch(() => undefined), 4000);
    return () => clearInterval(t);
  }, [load, missingId]);

  const isEscrow = (inquiry?.kind || "seller") === "escrow";
  const sellerName = isEscrow ? "SocialsFlip Escrow" : seller?.name || "Seller";
  const isBuyerParty =
    !!inquiry &&
    ((!!user &&
      (user.id === inquiry.buyerId ||
        (!!user.email &&
          user.email.toLowerCase() === inquiry.buyerEmail.toLowerCase()))) ||
      (!!emailQ &&
        emailQ.toLowerCase() === inquiry.buyerEmail.toLowerCase()));
  const isSellerParty =
    !isEscrow && !!user && !!inquiry && user.id === inquiry.sellerId;
  const isAdmin = user?.role === "admin";
  const canSend = isBuyerParty || isSellerParty || isAdmin;

  async function send() {
    if (!text.trim()) return;
    setErr("");
    try {
      await api(`/api/inquiries/${id}/messages`, {
        method: "POST",
        json: {
          text,
          asRole: isAdmin ? (isEscrow ? "admin" : asRole) : undefined,
          email: emailQ || inquiry?.buyerEmail,
        },
      });
      setText("");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  function partyName(from: string) {
    if (from === "seller") return sellerName;
    if (from === "admin" || from === "escrow" || from === "system") {
      return "SocialsFlip Escrow";
    }
    if (from === "buyer") return inquiry?.buyerName || "Buyer";
    return from;
  }

  function partyRole(from: string) {
    if (from === "seller") return "Seller";
    if (from === "buyer") return "Buyer";
    if (from === "admin" || from === "escrow" || from === "system") {
      return "Protected";
    }
    return undefined;
  }

  if (!inquiry) {
    const gone = missingId || /not found/i.test(err);
    if (gone || err) {
      return (
        <section className={`chat-room-panel ${embedded ? "embedded" : ""}`}>
          <div className="chat-room-missing">
            <h1>Chat with Escrow</h1>
            <p className="mut">
              {gone
                ? "That room was not open yet. Escrow is always available for buyers and sellers."
                : err}
            </p>
            <StartEscrowChat />
            <p style={{ marginTop: 16 }}>
              <Link href="/chats">All chats</Link>
            </p>
          </div>
        </section>
      );
    }
    return <p className="sec mut">Loading chat…</p>;
  }

  return (
    <section
      className={`chat-room-panel chat-screen chat-room ${isEscrow ? "escrow" : ""} ${embedded ? "embedded" : ""}`}
    >
      <Link className="chat-room-back" href={backHref}>
        ← All chats
      </Link>

      <header className={`chat-room-hero ${isEscrow ? "escrow" : ""}`}>
        <div className="chat-room-hero-main">
          {isEscrow ? (
            <span className="chat-room-av escrow" aria-hidden>
              SF
            </span>
          ) : seller?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={seller.avatarUrl} alt="" className="chat-room-av" />
          ) : (
            <span className="chat-room-av" aria-hidden>
              {(sellerName || "?").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p className="chat-kicker">
              {isEscrow ? "Protected support" : "Private room"}
            </p>
            <h1>
              {isEscrow ? "Chat with Escrow" : `Chat with ${sellerName}`}
              {seller?.verified && !isEscrow ? <VerifiedTick size={18} /> : null}
            </h1>
            <p className="sm mut" style={{ margin: 0 }}>
              {inquiry.subject}
              {isAdmin && seller?.dummy ? " · (dummy — reply as seller)" : ""}
            </p>
          </div>
        </div>
        {user ? (
          <div className="chat-room-actions">
            <button
              type="button"
              className="btn s o"
              onClick={async () => {
                if (!confirm("Delete this chat from your list?")) return;
                await api(`/api/inquiries/${id}`, {
                  method: "POST",
                  json: { action: "delete", email: emailQ },
                });
                window.location.href = "/chats";
              }}
            >
              Delete
            </button>
            {!isEscrow ? (
              <button
                type="button"
                className="btn s d"
                onClick={async () => {
                  if (
                    !confirm(
                      `Block ${isBuyerParty ? sellerName : inquiry.buyerName}?`
                    )
                  )
                    return;
                  await api(`/api/inquiries/${id}`, {
                    method: "POST",
                    json: { action: "block" },
                  });
                  setErr("Blocked. New messages from this person are stopped.");
                }}
              >
                Block
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {listing ? (
        <div className="chat-room-listing">
          <div>
            <span className="chat-kicker">Listing</span>
            <strong>
              <Link href={`/listing/${listing.id}`}>{listing.title}</Link>
            </strong>
            <span className="sm mut">{money(listing.price)}</span>
          </div>
          <Link className="btn s" href={`/listing/${listing.id}`}>
            Start escrow deal
          </Link>
        </div>
      ) : null}

      <div className="chat-room-banner">
        {isEscrow ? (
          <>
            Direct support for <b>{inquiry.buyerName}</b> with{" "}
            <b>SocialsFlip Escrow</b>. No seller is in this room.
          </>
        ) : (
          <>
            Three-way room: <b>{inquiry.buyerName}</b> · <b>{sellerName}</b> ·{" "}
            <b>Escrow</b>. Chat is free — pay only when you start a deal.
          </>
        )}
      </div>

      {err ? <p className="err">{err}</p> : null}

      <div className="chat chat-thread chat-room-thread" role="log">
        {inquiry.msgs.length === 0 ? (
          <div className="chat-room-empty">
            <b>Start the conversation</b>
            <p>Messages stay in this room. Escrow can step in if you need help.</p>
          </div>
        ) : null}
        {inquiry.msgs.map((m) => (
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
                    inquiry.seen,
                    inquiry.buyerId,
                    inquiry.buyerEmail
                  )
                : undefined
            }
          />
        ))}
        <div ref={endRef} />
      </div>

      {canSend ? (
        <form
          className="chat-compose chat-room-compose"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          {isAdmin && !isEscrow ? (
            <select
              value={asRole}
              onChange={(e) =>
                setAsRole(e.target.value as "admin" | "seller")
              }
              style={{ width: "auto", minWidth: 160 }}
              aria-label="Reply as"
            >
              <option value="admin">As Escrow</option>
              <option value="seller">As {sellerName}</option>
            </select>
          ) : null}
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              isEscrow
                ? isBuyerParty
                  ? "Message Escrow…"
                  : "Reply as Escrow…"
                : isBuyerParty
                  ? `Message ${sellerName}`
                  : isSellerParty
                    ? `Reply to ${inquiry.buyerName}`
                    : "Message…"
            }
            aria-label="Message"
          />
          <button className="btn buy-go chat-send" type="submit">
            Send
          </button>
        </form>
      ) : (
        <p className="mut sm" style={{ marginTop: 10 }}>
          Open this chat with the buyer email used to start it, or log in.
        </p>
      )}

      {!listing && seller && !isEscrow ? (
        <p className="sm" style={{ marginTop: 16 }}>
          Ready to buy? Browse{" "}
          <Link href={`/seller/${seller.id}`} style={{ color: "var(--a)" }}>
            {sellerName}&apos;s listings
          </Link>
          .
        </p>
      ) : null}
      {isEscrow ? (
        <p className="sm mut" style={{ marginTop: 16 }}>
          Need a seller chat instead? Open a listing and tap Chat with seller, or
          go to <Link href="/help">Help & Support</Link>.
        </p>
      ) : null}
    </section>
  );
}
