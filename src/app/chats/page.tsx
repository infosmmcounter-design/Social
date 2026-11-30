"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { StartEscrowChat } from "@/components/StartEscrowChat";
import { useLang } from "@/components/LanguageProvider";
import { readGuestEmail, saveGuestEmail } from "@/lib/guest-email";
import { withLocalePrefix } from "@/lib/i18n/locale-path";

type Row = {
  source: "inquiry" | "deal";
  id: number;
  kind: "seller" | "escrow" | "deal";
  title: string;
  subject: string;
  preview: string;
  updatedAt: string;
  unread: number;
  sellerName: string;
  buyerName: string;
  buyerEmail: string;
};

function kindLabel(kind: Row["kind"]) {
  if (kind === "escrow") return "Escrow";
  if (kind === "deal") return "Deal room";
  return "Seller";
}

function whenLabel(iso: string) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const diff = Date.now() - t;
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function EscrowStartForm() {
  const { user } = useAuth();
  const { locale } = useLang();
  const router = useRouter();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || readGuestEmail());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const mail = email.trim().toLowerCase();
      saveGuestEmail(mail);
      const res = await api<{ inquiry: { id: number } }>("/api/inquiries", {
        method: "POST",
        json: {
          kind: "escrow",
          name: name.trim() || "Guest",
          email: mail,
          message: "",
          subject: "Chat with Escrow",
        },
      });
      router.push(
        withLocalePrefix(
          `/chat/${res.inquiry.id}?email=${encodeURIComponent(mail)}`,
          locale
        )
      );
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not open the chat");
      setBusy(false);
    }
  }

  return (
    <form className="chat-premium-card" id="escrow-start" onSubmit={start}>
      <p className="chat-kicker">Protected support</p>
      <h2 style={{ marginTop: 0 }}>Open escrow chat</h2>
      <p className="sm mut">
        Private room with SocialsFlip escrow only — sellers never join this
        thread.
      </p>
      <label>Your name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} required />
      <label>Your email</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        required
      />
      {err ? <p className="err">{err}</p> : null}
      <button
        className="btn buy-go"
        style={{ marginTop: 12, width: "auto" }}
        type="submit"
        disabled={busy}
      >
        {busy ? "Opening…" : "Start escrow chat"}
      </button>
    </form>
  );
}

function ChatsInner() {
  const { user, loading } = useAuth();
  const { t, locale } = useLang();
  const router = useRouter();
  const search = useSearchParams();
  const startEscrow = search.get("start") === "escrow";
  const opened = useRef(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  async function load(forEmail?: string) {
    setErr("");
    setBusy(true);
    try {
      const mail = (forEmail || "").trim().toLowerCase();
      if (mail) saveGuestEmail(mail);
      const q = !user && mail ? `?email=${encodeURIComponent(mail)}` : "";
      const d = await api<{ chats: Row[] }>(`/api/chats${q}`);
      setRows(d.chats || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load chats");
      setRows([]);
    } finally {
      setBusy(false);
      setReady(true);
    }
  }

  useEffect(() => {
    if (loading) return;
    const saved = readGuestEmail();
    if (saved) setEmail(saved);
    if (user) {
      load().catch(() => undefined);
      return;
    }
    if (saved) {
      load(saved).catch(() => undefined);
      return;
    }
    setReady(true);
  }, [user, loading]);

  useEffect(() => {
    if (!startEscrow || loading || !user || opened.current) return;
    opened.current = true;
    if (user.email) saveGuestEmail(user.email);
    api<{ inquiry: { id: number } }>("/api/inquiries", {
      method: "POST",
      json: {
        kind: "escrow",
        name: user.name || "Member",
        email: user.email || "",
        message: "",
        subject: "Chat with Escrow",
      },
    })
      .then((res) => {
        router.replace(withLocalePrefix(`/chat/${res.inquiry.id}`, locale));
      })
      .catch(() => {
        opened.current = false;
      });
  }, [startEscrow, loading, user, locale, router]);

  const sellerRows = rows.filter((r) => r.kind !== "escrow");
  const escrowRows = rows.filter((r) => r.kind === "escrow" && r.id > 0);
  const unreadTotal = rows.reduce((n, r) => n + (r.unread || 0), 0);

  function hrefFor(r: Row) {
    const mail = encodeURIComponent(email || r.buyerEmail || "");
    if (r.source === "deal") return `/deal/${r.id}?email=${mail}`;
    if (!r.id) return "/chats?start=escrow";
    return `/chat/${r.id}?email=${mail}`;
  }

  function list(items: Row[], escrow = false) {
    return items.map((r) => (
      <Link
        key={`${r.source}-${r.id}`}
        className={`chat-premium-row ${escrow || r.kind === "escrow" ? "escrow" : ""} ${r.unread ? "has-unread" : ""}`}
        href={hrefFor(r)}
      >
        <span className={`chat-premium-av ${r.kind === "escrow" ? "escrow" : r.kind === "deal" ? "deal" : ""}`} aria-hidden>
          {r.kind === "escrow" ? "SF" : r.kind === "deal" ? "◆" : (r.sellerName || r.title || "?").slice(0, 1).toUpperCase()}
        </span>
        <div className="chat-premium-main">
          <div className="chat-premium-top">
            <b>
              {r.kind === "escrow" ? t("chat.withEscrow") : r.title}
            </b>
            <time>{whenLabel(r.updatedAt)}</time>
          </div>
          <span className="chat-premium-kind">{kindLabel(r.kind)}</span>
          {r.kind !== "escrow" && r.subject ? (
            <small>{r.subject}</small>
          ) : null}
          <p>{r.preview || "No messages yet — open to say hello."}</p>
        </div>
        <div className="chat-premium-meta">
          {r.unread > 0 ? <span className="chat-unread">{r.unread}</span> : null}
          <span className="chat-open">Open</span>
        </div>
      </Link>
    ));
  }

  return (
    <section className="sec chat-sections chat-premium-page">
      <header className="chat-premium-hero">
        <p className="chat-kicker">Inbox</p>
        <h1>{t("nav.chats")}</h1>
        <p>
          Full-page rooms for sellers, deal escrow, and SocialsFlip support —
          clear, private, and always on hand.
        </p>
        <div className="chat-premium-stats">
          <div>
            <strong>{rows.length}</strong>
            <span>Conversations</span>
          </div>
          <div>
            <strong>{unreadTotal}</strong>
            <span>Unread</span>
          </div>
          <div>
            <strong>{escrowRows.length || (user ? 1 : 0)}</strong>
            <span>Escrow</span>
          </div>
        </div>
      </header>

      {startEscrow && !user ? <EscrowStartForm /> : null}

      {!user && !startEscrow ? (
        <form
          className="chat-premium-card"
          onSubmit={(e) => {
            e.preventDefault();
            load(email);
          }}
        >
          <p className="chat-kicker">Guest access</p>
          <h2 style={{ marginTop: 0 }}>Find my chats</h2>
          <p className="sm mut">
            Use the email you typed when you started a chat or a deal.
          </p>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <button className="btn" style={{ marginTop: 12 }} type="submit" disabled={busy}>
            {busy ? "Looking…" : "Find my chats"}
          </button>
        </form>
      ) : null}

      {err ? <p className="err">{err}</p> : null}
      {!ready || busy ? <p className="mut">Loading chats…</p> : null}

      <div className="chat-premium-block">
        <div className="chat-premium-block-head">
          <div>
            <h2>Seller & deal chats</h2>
            <p className="sm mut">Pre-deal questions and active escrow rooms.</p>
          </div>
        </div>
        <div className="chat-premium-list">
          {list(sellerRows)}
          {ready && !busy && !sellerRows.length ? (
            <div className="chat-premium-empty">
              <b>No seller chats yet</b>
              <p>Open a listing and tap Chat with Seller to start a private room.</p>
              <Link className="btn s" href="/">
                Browse listings
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      <div className="chat-premium-block escrow">
        <div className="chat-premium-block-head">
          <div>
            <h2>Escrow support</h2>
            <p className="sm mut">
              Always available for buyers and sellers — no seller in the room.
            </p>
          </div>
        </div>
        <div className="chat-premium-list">
          {list(escrowRows, true)}
          {!escrowRows.length && !(startEscrow && !user) ? (
            <article className="chat-premium-row escrow standout">
              <span className="chat-premium-av escrow" aria-hidden>
                SF
              </span>
              <div className="chat-premium-main">
                <div className="chat-premium-top">
                  <b>{t("chat.withEscrow")}</b>
                </div>
                <span className="chat-premium-kind">Protected</span>
                <p>
                  Talk with SocialsFlip escrow about payments, delivery, or
                  disputes. Sellers never see this thread.
                </p>
              </div>
              <div className="chat-premium-meta">
                <StartEscrowChat />
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default function ChatsPage() {
  return (
    <Suspense fallback={<p className="sec mut">Loading chats…</p>}>
      <ChatsInner />
    </Suspense>
  );
}
