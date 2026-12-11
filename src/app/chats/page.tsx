"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { StartEscrowChat } from "@/components/StartEscrowChat";
import { InquiryChatRoom } from "@/components/InquiryChatRoom";
import { BrandLogo } from "@/components/BrandLogo";
import { VerifiedTick } from "@/components/VerifiedTick";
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
  sellerUsername?: string;
  sellerVerified?: boolean;
  sellerAvatarUrl?: string;
  buyerName: string;
  buyerEmail: string;
  listingId?: number | null;
  listingTitle?: string;
  listingThumb?: string;
  buyingLabel?: string;
};

function kindLabel(kind: Row["kind"], tr: (k: import("@/lib/i18n/messages").MsgKey) => string) {
  if (kind === "escrow") return tr("chats.escrow");
  if (kind === "deal") return tr("chats.dealRoom");
  return tr("chats.seller");
}

function whenLabel(iso: string, justNow: string) {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  const diff = Date.now() - ts;
  if (diff < 60_000) return justNow;
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function openKey(r: Row) {
  return `${r.source}:${r.id}`;
}

function parseOpen(raw: string | null): { source: "inquiry" | "deal"; id: number } | null {
  if (!raw) return null;
  const m = /^(inquiry|deal):(\d+)$/.exec(raw.trim());
  if (!m) return null;
  const id = Number(m[2]);
  if (!Number.isFinite(id) || id <= 0) return null;
  return { source: m[1] as "inquiry" | "deal", id };
}

function EscrowStartForm() {
  const { user } = useAuth();
  const { t, locale } = useLang();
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
          `/chats?open=inquiry:${res.inquiry.id}&email=${encodeURIComponent(mail)}`,
          locale
        )
      );
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : t("chats.openFailed"));
      setBusy(false);
    }
  }

  return (
    <form className="chat-premium-card" id="escrow-start" onSubmit={start}>
      <p className="chat-kicker">{t("chats.protectedSupport")}</p>
      <h2 style={{ marginTop: 0 }}>{t("chats.openEscrowTitle")}</h2>
      <p className="sm mut">{t("chats.openEscrowBlurb")}</p>
      <label>{t("chats.yourName")}</label>
      <input value={name} onChange={(e) => setName(e.target.value)} required />
      <label>{t("chats.yourEmail")}</label>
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
        {busy ? t("chats.opening") : t("chats.startEscrow")}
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
  const open = parseOpen(search.get("open"));
  const emailFromQ = search.get("email") || "";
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
      setErr(e instanceof Error ? e.message : t("chats.loadFailed"));
      setRows([]);
    } finally {
      setBusy(false);
      setReady(true);
    }
  }

  useEffect(() => {
    if (loading) return;
    const saved = readGuestEmail();
    if (emailFromQ) setEmail(emailFromQ);
    else if (saved) setEmail(saved);
    if (user) {
      load().catch(() => undefined);
      return;
    }
    const mail = emailFromQ || saved;
    if (mail) {
      load(mail).catch(() => undefined);
      return;
    }
    setReady(true);
  }, [user, loading, emailFromQ]);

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
        router.replace(
          withLocalePrefix(`/chats?open=inquiry:${res.inquiry.id}`, locale)
        );
      })
      .catch(() => {
        opened.current = false;
      });
  }, [startEscrow, loading, user, locale, router]);

  // Deal rooms keep their full deal page (payment/status UI).
  useEffect(() => {
    if (!open || open.source !== "deal") return;
    const mail = encodeURIComponent(email || emailFromQ || "");
    router.replace(
      withLocalePrefix(`/deal/${open.id}${mail ? `?email=${mail}` : ""}`, locale)
    );
  }, [open, email, emailFromQ, locale, router]);

  const sellerRows = rows.filter((r) => r.kind !== "escrow");
  const escrowRows = rows.filter((r) => r.kind === "escrow" && r.id > 0);
  const unreadTotal = rows.reduce((n, r) => n + (r.unread || 0), 0);
  const activeEscrow = escrowRows.length;

  const selectedInquiry =
    open?.source === "inquiry"
      ? rows.find((r) => r.source === "inquiry" && r.id === open.id) || null
      : null;
  const showThread = !!(open?.source === "inquiry" && open.id > 0);

  function hrefFor(r: Row) {
    const mail = encodeURIComponent(email || r.buyerEmail || "");
    if (r.source === "deal") {
      return `/deal/${r.id}${mail ? `?email=${mail}` : ""}`;
    }
    if (!r.id) return "/chats?start=escrow";
    return `/chats?open=inquiry:${r.id}${mail ? `&email=${mail}` : ""}`;
  }

  function list(items: Row[], escrow = false) {
    return items.map((r) => {
      const selected = open && openKey(r) === `${open.source}:${open.id}`;
      const isEscrow = escrow || r.kind === "escrow";
      const displayName = isEscrow ? t("chat.withEscrow") : r.title;
      const handle =
        !isEscrow && r.sellerUsername
          ? `@${r.sellerUsername}`
          : isEscrow
            ? "@escrow"
            : "";
      const buying =
        r.buyingLabel ||
        r.listingTitle ||
        (r.kind === "deal" ? `Deal #${r.id}` : r.subject) ||
        "";
      const initial = (displayName || "?").slice(0, 1).toUpperCase();
      return (
        <Link
          key={`${r.source}-${r.id}`}
          className={`chat-premium-row chat-inbox-row ${isEscrow ? "escrow" : ""} ${r.unread ? "has-unread" : ""} ${selected ? "selected" : ""}`}
          href={hrefFor(r)}
        >
          <span
            className={`chat-premium-av ${isEscrow ? "escrow" : r.kind === "deal" ? "deal" : ""}`}
            aria-hidden
          >
            {!isEscrow && r.sellerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.sellerAvatarUrl} alt="" />
            ) : isEscrow ? (
              "SF"
            ) : (
              initial
            )}
          </span>
          <div className="chat-premium-main">
            <div className="chat-premium-top">
              <b className="chat-inbox-name">
                {displayName}
                {!isEscrow && r.sellerVerified ? (
                  <VerifiedTick size={14} />
                ) : null}
              </b>
              <time>{whenLabel(r.updatedAt, t("chats.justNow"))}</time>
            </div>
            {handle ? <span className="chat-inbox-handle">{handle}</span> : null}
            <p className="chat-inbox-buying">
              <span>{t("deals.buying")}</span>
              {buying ? ` · ${buying}` : ""}
            </p>
            <p className="chat-inbox-preview">{r.preview || t("chats.noMessages")}</p>
          </div>
          <div className="chat-premium-meta">
            {r.listingThumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="chat-inbox-thumb" src={r.listingThumb} alt="" />
            ) : (
              <span className={`chat-premium-kind ${isEscrow ? "escrow" : ""}`}>
                {kindLabel(r.kind, t)}
              </span>
            )}
            {r.unread > 0 ? <span className="chat-unread">{r.unread}</span> : null}
          </div>
        </Link>
      );
    });
  }

  const listPane = (
    <div className="chat-premium-pane list">
      <header className="chat-premium-hero">
        <p className="chat-kicker">{t("chats.inbox")}</p>
        <h1>{t("nav.chats")}</h1>
        <p>{t("chats.heroBlurb")}</p>
        <div className="chat-premium-stats">
          <div>
            <strong>{rows.length}</strong>
            <span>{t("chats.conversations")}</span>
          </div>
          <div>
            <strong>{unreadTotal}</strong>
            <span>{t("chats.unread")}</span>
          </div>
          <div>
            <strong>{activeEscrow}</strong>
            <span>{t("chats.escrow")}</span>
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
          <p className="chat-kicker">{t("chats.guestAccess")}</p>
          <h2 style={{ marginTop: 0 }}>{t("chats.findTitle")}</h2>
          <p className="sm mut">{t("chats.findBlurb")}</p>
          <label>{t("common.email")}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <button className="btn" style={{ marginTop: 12 }} type="submit" disabled={busy}>
            {busy ? t("chats.looking") : t("chats.findCta")}
          </button>
        </form>
      ) : null}

      {err ? <p className="err">{err}</p> : null}
      {!ready || busy ? <p className="mut">{t("chats.loadingList")}</p> : null}

      <div className="chat-premium-block">
        <div className="chat-premium-block-head">
          <div>
            <h2>{t("chats.sellerDealTitle")}</h2>
            <p className="sm mut">{t("chats.sellerDealBlurb")}</p>
          </div>
        </div>
        <div className="chat-premium-list">
          {list(sellerRows)}
          {ready && !busy && !sellerRows.length ? (
            <div className="chat-premium-empty">
              <b>{t("chats.noSellerYet")}</b>
              <p>{t("chats.noSellerHint")}</p>
              <Link className="btn s" href="/">
                {t("chats.browseListings")}
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      <div className="chat-premium-block escrow">
        <div className="chat-premium-block-head">
          <div>
            <h2>{t("chats.escrowSupport")}</h2>
            <p className="sm mut">{t("chats.escrowSupportBlurb")}</p>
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
                <span className="chat-premium-kind">{t("chats.protected")}</span>
                <p>{t("chats.escrowStandout")}</p>
              </div>
              <div className="chat-premium-meta">
                <StartEscrowChat />
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </div>
  );

  const threadPane = showThread ? (
    <div className="chat-premium-pane thread">
      <InquiryChatRoom
        id={open!.id}
        emailQ={emailFromQ || email || selectedInquiry?.buyerEmail || ""}
        backHref="/chats"
        embedded
      />
    </div>
  ) : (
    <div className="chat-premium-pane thread empty-desk" aria-hidden={!showThread}>
      <div className="chat-premium-empty-thread">
        <BrandLogo href="/" size={48} showWord={false} />
        <b>{t("nav.chats")}</b>
        <p>{t("chats.heroBlurb")}</p>
      </div>
    </div>
  );

  return (
    <section
      className={`sec chat-sections chat-premium-page ${showThread ? "has-thread" : ""}`}
    >
      {listPane}
      {threadPane}
    </section>
  );
}

export default function ChatsPage() {
  const { t } = useLang();
  return (
    <Suspense fallback={<p className="sec mut">{t("chats.loadingList")}</p>}>
      <ChatsInner />
    </Suspense>
  );
}
