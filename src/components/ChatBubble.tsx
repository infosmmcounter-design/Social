"use client";

export type ChatBubbleRole = "buyer" | "seller" | "admin" | "escrow" | string;

type Props = {
  from: ChatBubbleRole;
  text: string;
  createdAt: string;
  /** Display name for buyer or seller (from API parties — never inferred from text). */
  name: string;
  /** Optional role caption under the name, e.g. "Buyer" / "Seller". */
  roleLabel?: string;
  /** Seller bubbles only: show read receipt on the right. */
  read?: boolean;
};

function formatStamp(iso: string) {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isEscrowRole(from: ChatBubbleRole) {
  return from === "admin" || from === "escrow" || from === "system";
}

function EscrowShield({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <path
        d="M32 2.2 56 12.6v17.2c0 15.2-9.6 26.2-24 33.2C17.6 56 8 45 8 29.8V12.6L32 2.2Z"
        fill="#0A1F1A"
      />
      <path
        d="M32 5.2 52.6 14.2v14.8c0 13.2-8.2 23-20.6 29.2C19.6 52 11.4 42.2 11.4 29V14.2L32 5.2Z"
        stroke="#24AE8F"
        strokeWidth="1.6"
      />
      <circle cx="32" cy="22" r="7" fill="#24AE8F" />
      <path
        d="M28.6 22.1 31 24.6 35.8 19.4"
        stroke="#0A1F1A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 36h20M26 42h12"
        stroke="#7DDEC4"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Absolute role alignment (from DB/API `from` only):
 * Buyer → left · Seller → right · SocialsFlip Escrow/Admin/System → center card.
 */
export function ChatBubble({
  from,
  text,
  createdAt,
  name,
  roleLabel,
  read,
}: Props) {
  const stamp = formatStamp(createdAt);

  if (isEscrowRole(from)) {
    return (
      <article className="m-escrow-card" role="article">
        <header className="m-escrow-card-head">
          <span className="m-escrow-shield" aria-hidden>
            <EscrowShield size={28} />
          </span>
          <div>
            <strong>SocialsFlip Escrow</strong>
            {roleLabel ? <span className="m-escrow-role">{roleLabel}</span> : null}
          </div>
        </header>
        <p className="m-escrow-body">{text}</p>
        {stamp ? <time className="m-escrow-time">{stamp}</time> : null}
      </article>
    );
  }

  const side = from === "seller" ? "seller" : "buyer";
  const showRead = side === "seller" && read !== undefined;

  return (
    <article className={`m-bubble m-${side}`} role="article">
      <header className="m-bubble-meta">
        <span className="m-bubble-name">{name}</span>
        {roleLabel ? <span className="m-bubble-role">{roleLabel}</span> : null}
      </header>
      <p className="m-bubble-text">{text}</p>
      <footer className="m-bubble-foot">
        {stamp ? <time>{stamp}</time> : null}
        {showRead ? (
          <span className={`m-read ${read ? "on" : ""}`} aria-label={read ? "Read" : "Sent"}>
            {read ? "Read" : "Sent"}
          </span>
        ) : null}
      </footer>
    </article>
  );
}
