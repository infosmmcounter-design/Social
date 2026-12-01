"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/api";
import { ESCROW_FEE_PCT, money, trustFromRating } from "@/lib/constants";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";
import { StartEscrowChat } from "@/components/StartEscrowChat";
import { VerifiedTick } from "@/components/VerifiedTick";
import { ListingCard } from "@/components/ListingCard";
import { WalletHub } from "@/components/WalletHub";

type Deposit = {
  id: number;
  amount: number;
  note: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  network?: string;
  address?: string;
  expectedMicro?: string;
  expiresAt?: string;
  confirmations?: number;
  txHash?: string | null;
};

const ICONS = ["😎", "🚀", "🎯", "🦊", "🦁", "🐼", "🌟", "💎", "🔥", "🎵", "📸", "💼", "⚡", "👑", "🤝"];

function iconAvatar(emoji: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="64" fill="#1a1408"/><text x="64" y="86" text-anchor="middle" font-size="72">${emoji}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function AccountInner() {
  const { user, loading, refresh, setUser, logout } = useAuth();
  const { t } = useLang();
  const search = useSearchParams();
  const welcome = search.get("welcome") === "1";
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState(false);
  const [balance, setBalance] = useState(0);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [depositOpen, setDepositOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());
  const askedVerify = useRef(false);
  const [panel, setPanel] = useState<
    | "notes"
    | "help"
    | "settings"
    | "how"
    | "escrow"
    | "fees"
    | "rules"
    | "chats"
    | "verify"
    | "listings"
    | ""
  >("");
  const [currentPw, setCurrentPw] = useState("");
  const [backupPw, setBackupPw] = useState("");
  const [freshCode, setFreshCode] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [deletePw, setDeletePw] = useState("");
  const [chats, setChats] = useState<{ id: number; source: "inquiry" | "deal"; kind: string; title: string; subject: string; preview: string }[]>([]);
  const [myListings, setMyListings] = useState<
    {
      id: number;
      title: string;
      cat: string;
      price: number;
      img?: string;
      coverUrl?: string;
      stock?: number;
      soldCount?: number;
      soldOut?: boolean;
      listingType?: string;
      isFreelance?: boolean;
      listed?: boolean;
      status?: string;
      seller?: {
        id?: number;
        name: string;
        verified?: boolean;
        official?: boolean;
        avatarUrl?: string;
      } | null;
    }[]
  >([]);
  const [feePct, setFeePct] = useState(ESCROW_FEE_PCT);

  useEffect(() => {
    api<{ fee?: number }>("/api/settings/public")
      .then((d) => {
        if (typeof d.fee === "number" && Number.isFinite(d.fee)) setFeePct(d.fee);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setCountry(user.country || "");
    setBio(user.bio || "");
    if (welcome) {
      setEditing(true);
      setMsg(
        user.google
          ? t("account.welcomeGoogle")
          : t("account.welcomeReady")
      );
    }
    api<{ balance: number; deposits: Deposit[] }>("/api/wallet")
      .then((d) => {
        setBalance(d.balance);
        setDeposits(d.deposits || []);
      })
      .catch(() => undefined);
    api<{ chats: typeof chats }>("/api/chats")
      .then((d) => setChats(d.chats || []))
      .catch(() => setChats([]));
    if (user.role === "seller" || user.role === "admin") {
      api<{ listings: typeof myListings }>("/api/listings?mine=1&lite=0")
        .then((d) => setMyListings(d.listings || []))
        .catch(() => setMyListings([]));
    }
  }, [user, welcome]);

  useEffect(() => {
    if (user?.idStatus !== "pending") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [user?.idStatus]);

  const verifyRemain =
    user?.idStatus === "pending" && user.idVerifyAt
      ? Math.max(0, Date.parse(user.idVerifyAt) - now)
      : 0;

  useEffect(() => {
    if (user?.idStatus !== "pending" || verifyRemain > 0) {
      askedVerify.current = false;
      return;
    }
    if (askedVerify.current) return;
    askedVerify.current = true;
    refresh();
  }, [user?.idStatus, verifyRemain, refresh]);

  async function saveAvatar(avatarUrl: string) {
    if (!user) return;
    setErr("");
    setMsg("");
    try {
      const d = await api<{ user: NonNullable<typeof user> }>("/api/account", {
        method: "POST",
        json: { name: name || user.name, country, bio, phone, avatarUrl },
      });
      setUser(d.user);
      setMsg(t("account.photoSaved"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function onPhoto(file: File) {
    const img = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = Math.max(256 / img.width, 256 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
    await saveAvatar(canvas.toDataURL("image/jpeg", 0.72));
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const d = await api<{ user: NonNullable<typeof user> }>("/api/account", {
        method: "POST",
        json: { name, country, bio, phone },
      });
      setUser(d.user);
      await refresh();
      setEditing(false);
      setMsg(t("account.saved"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  if (loading) return <p className="sec mut">{t("common.loading")}</p>;

  if (!user) {
    return (
      <section className="sec" style={{ maxWidth: 520 }}>
        <h1>{t("nav.account")}</h1>
        <p className="mut">{t("account.login")}</p>
        <div className="row">
          <Link className="btn" href="/auth/login">
            {t("nav.login")}
          </Link>
          <Link className="btn o" href="/auth/signup">
            {t("nav.signup")}
          </Link>
        </div>
      </section>
    );
  }

  const days = Math.max(
    1,
    Math.round((Date.now() - new Date(user.joinedAt).getTime()) / 86400000)
  );
  const initial = (user.name || "?").slice(0, 1).toUpperCase();
  const trust = trustFromRating(Number(user.rating || 0), Number(user.reviewCount || 0));
  const isSeller = user.role === "seller" || user.role === "admin";
  const dashHref =
    user.role === "admin"
      ? "/admin"
      : user.role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/buyer";
  const publicHref = `/seller/${user.id}`;
  async function submitId(file: File) {
    if (!file.type.startsWith("image/")) {
      setErr(t("account.idChoosePhoto"));
      return;
    }
    if (file.size > 2_000_000) {
      setErr(t("account.idUnder2mb"));
      return;
    }
    const image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read the photo."));
      reader.readAsDataURL(file);
    });
    setErr("");
    try {
      const d = await api<{ user: typeof user; message?: string }>(
        "/api/account/id",
        { method: "POST", json: { image } }
      );
      setUser(d.user);
      setNow(Date.now());
      setMsg(d.message || t("account.idSubmitted"));
      setPanel("verify");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    }
  }

  const menuRows: {
    id?: typeof panel | "link";
    href?: string;
    label: string;
    hint?: string;
    accent?: string;
  }[] = [
    { href: dashHref, label: t("account.menuDashboard"), hint: t("account.menuDashboardHint") },
    ...(isSeller
      ? [
          {
            id: "listings" as const,
            label: t("account.menuListings"),
            hint: myListings.length
              ? t("account.menuListingsLive").replace("{n}", String(myListings.length))
              : t("account.menuListingsHint"),
          },
        ]
      : []),
    { href: "/deals", label: t("account.menuDeals"), hint: t("account.menuDealsHint") },
    {
      id: "verify",
      label: t("account.menuVerify"),
      hint: user.verified
        ? t("account.menuVerifyOk")
        : user.idStatus === "pending"
          ? t("account.menuVerifyPending")
          : t("account.menuVerifyNone"),
      accent: user.verified ? "ok" : "warn",
    },
    { id: "notes", label: t("account.menuNotif"), hint: t("account.menuNotifHint") },
    { href: "/chats", label: t("account.menuChats"), hint: t("account.menuChatsHint") },
    { href: "/help", label: t("account.menuHelp"), hint: t("account.menuHelpHint") },
    ...(isSeller
      ? [
          {
            href: publicHref,
            label: t("account.menuPublic"),
            hint: t("account.menuPublicHint"),
          },
        ]
      : [
          {
            href: "/dashboard/seller",
            label: t("account.menuBecomeSeller"),
            hint: t("account.menuBecomeSellerHint"),
          },
        ]),
    { id: "settings", label: t("account.menuSettings"), hint: t("account.menuSettingsHint") },
  ];

  return (
    <section className="sec account-page account-premium">
      {msg ? <p className="okmsg">{msg}</p> : null}
      {err ? <p className="err">{err}</p> : null}

      <header className="acc-hero">
        <div className="acc-hero-top">
          <label className="acc-av-wrap" title={t("account.changePhoto")}>
            <span className="account-av acc-av" aria-hidden>
              {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initial}
            </span>
            <span className="acc-av-cam" aria-hidden>
              ✎
            </span>
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onPhoto(file);
                e.target.value = "";
              }}
            />
          </label>
          <div className="acc-hero-meta">
            <p className="acc-kicker">
              {user.role === "admin"
                ? "Admin"
                : user.role === "seller"
                  ? t("account.seller")
                  : t("account.buyer")}
              {user.verified ? ` · ${t("account.verified")}` : ""}
              {user.country ? ` · ${user.country}` : ""}
            </p>
            <h1>
              {user.name}
              {user.verified ? <VerifiedTick size={18} /> : null}
            </h1>
            {user.username ? <p className="acc-handle">@{user.username}</p> : null}
            {user.email ? <p className="acc-email">{user.email}</p> : null}
          </div>
        </div>
        <div className="acc-hero-btns">
          <button
            type="button"
            className="acc-glass-btn"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? t("account.closeEditor") : t("account.editProfile")}
          </button>
          {isSeller ? (
            <Link className="acc-glass-btn" href={publicHref}>
              {t("account.viewProfile")}
            </Link>
          ) : (
            <Link className="acc-glass-btn" href="/dashboard/seller">
              {t("account.startSelling")}
            </Link>
          )}
        </div>
        <button
          type="button"
          className="acc-wallet-strip"
          onClick={() => setDepositOpen(true)}
        >
          <span>
            <b>{t("wallet.title")}</b>
            <small>{t("account.walletStrip")}</small>
          </span>
          <em>
            {money(balance)} <span aria-hidden>›</span>
          </em>
        </button>
      </header>

      {editing ? (
        <form className="card hl-card acc-edit-card" onSubmit={saveProfile}>
          <p className="acc-kicker dark">{t("account.profileEditor")}</p>
          <h2 style={{ marginTop: 0 }}>{t("account.editPublic")}</h2>
          <label>{t("account.photoOrIcon")}</label>
          <div className="emoji-row">
            {ICONS.map((emoji) => (
              <button key={emoji} type="button" onClick={() => saveAvatar(iconAvatar(emoji))}>
                {emoji}
              </button>
            ))}
          </div>
          <label className="btn s o" style={{ marginTop: 10, display: "inline-block" }}>
            Upload photo
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onPhoto(file);
                e.target.value = "";
              }}
            />
          </label>
          <label>{t("listing.yourName")}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
          <label>{t("account.country")}</label>
          <input value={country} onChange={(e) => setCountry(e.target.value)} />
          <label>{t("account.phone")}</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label>{t("account.bio")}</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          <button className="btn buy-go" type="submit" style={{ marginTop: 12 }}>
            {t("account.save")}
          </button>
        </form>
      ) : null}

      <div className="acc-trust-card">
        <div className="acc-trust-head">
          <div>
            <p className="acc-kicker dark">Your trust level</p>
            <strong className={trust.risky ? "acc-fee warn" : "acc-fee"}>
              Escrow fee: {feePct}%
            </strong>
            <p className="sm mut" style={{ margin: "4px 0 0" }}>
              Buyer pays listing price + {feePct}% on every deal.
            </p>
          </div>
          <span className={`acc-trust-pill ${trust.risky ? "warn" : ""}`}>
            {trust.label}
          </span>
        </div>
        <div className="account-stats acc-stats">
          <div>
            <strong>{user.reviewCount || 0}</strong>
            <span>{t("nav.deals")}</span>
          </div>
          <div>
            <strong>{user.rating ? user.rating.toFixed(1) : "—"}</strong>
            <span>{t("reviews.rating")}</span>
          </div>
          <div>
            <strong>{days}</strong>
            <span>{t("account.days")}</span>
          </div>
        </div>
        <div className="acc-trust-bar" aria-hidden>
          <span style={{ width: `${Math.min(100, trust.percent)}%` }} />
        </div>
        <p className="sm mut" style={{ margin: "8px 0 0" }}>
          Next goal: keep 4.5★+ for Excellent trust.
        </p>
        <ul className="acc-check">
          <li className={user.email ? "on" : ""}>
            <span aria-hidden>{user.email ? "✓" : "○"}</span> Email on file
          </li>
          <li className={user.verified ? "on" : ""}>
            <span aria-hidden>{user.verified ? "✓" : "○"}</span>{" "}
            {user.verified
              ? t("account.idVerified")
              : user.idStatus === "pending"
                ? t("account.idPending")
                : t("account.idNone")}
          </li>
        </ul>
      </div>

      <nav className="acc-menu" aria-label={t("account.menuAria")}>
        {menuRows.map((row) => {
          const active = row.id && panel === row.id;
          const inner = (
            <>
              <span className="acc-menu-ico" aria-hidden>
                {row.label.slice(0, 1)}
              </span>
              <span className="acc-menu-text">
                <b>{row.label}</b>
                {row.hint ? (
                  <small className={row.accent === "warn" ? "warn" : row.accent === "ok" ? "ok" : ""}>
                    {row.hint}
                  </small>
                ) : null}
              </span>
              <span className="acc-menu-chev" aria-hidden>
                ›
              </span>
            </>
          );
          if (row.href) {
            return (
              <Link key={row.label} className="acc-menu-row" href={row.href}>
                {inner}
              </Link>
            );
          }
          return (
            <button
              key={row.label}
              type="button"
              className={`acc-menu-row ${active ? "on" : ""}`}
              onClick={() =>
                setPanel(panel === row.id ? "" : (row.id as typeof panel))
              }
            >
              {inner}
            </button>
          );
        })}
      </nav>

      {isSeller && panel === "listings" ? (
        <div className="account-listings acc-block">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <p className="acc-kicker dark">Marketplace</p>
              <h2 style={{ margin: 0 }}>Your listings</h2>
              <p className="sm mut" style={{ margin: "4px 0 0" }}>
                Opened from Listings — keeps Logout and account tools reachable above.
              </p>
            </div>
            <Link className="btn s" href="/dashboard/seller">
              Manage
            </Link>
          </div>
          <div className="grid seller-mine-grid" style={{ marginTop: 12 }}>
            {myListings.slice(0, 8).map((l) => (
              <div key={l.id} className="seller-mine-card">
                <ListingCard
                  feePct={feePct}
                  listing={{
                    ...l,
                    img: l.coverUrl || l.img || `/api/listings/${l.id}/cover`,
                    seller: l.seller || {
                      id: user.id,
                      name: user.name,
                      verified: user.verified,
                      official: user.official,
                      avatarUrl: user.avatarUrl,
                    },
                  }}
                />
                <div className="seller-mine-actions">
                  <span className={`pill ${l.listed ? "g" : "w"}`}>
                    {l.status || "approved"}
                    {l.listed ? " · live" : ""}
                  </span>
                  <Link className="btn s" href={`/dashboard/seller?edit=${l.id}`}>
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
          {!myListings.length ? (
            <div className="acc-empty">
              <b>No listings yet</b>
              <p>Publish your first account or freelance gig.</p>
              <Link className="btn buy-go" href="/dashboard/seller">
                Create listing
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      {(panel === "verify" || (!user.verified && user.role !== "admin" && panel === "")) &&
      user.role !== "admin" ? (
        <div className="card verify-card acc-block">
          <p className="acc-kicker dark">Trust</p>
          <h2 style={{ marginTop: 0 }}>Verify your profile</h2>
          {user.verified ? (
            <p className="sm">
              Verified. Buyers see the mark next to your name. You can publish listings.
            </p>
          ) : user.idStatus === "pending" ? (
            <>
              <p className="sm">Verification in progress.</p>
              <p className="verify-clock" aria-live="polite">
                {String(Math.floor(Math.ceil(verifyRemain / 1000) / 60)).padStart(2, "0")}:
                {String(Math.ceil(verifyRemain / 1000) % 60).padStart(2, "0")}
              </p>
            </>
          ) : (
            <>
              <p className="sm mut">
                Submit your ID card to verify your profile. Listing is available only after verification.
              </p>
              <label className="btn buy-go" style={{ display: "inline-flex" }}>
                Submit ID card
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) await submitId(file);
                  }}
                />
              </label>
            </>
          )}
        </div>
      ) : null}

      <WalletHub
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        onBalance={(n) => setBalance(n)}
      />

      <div className="acc-help-card">
        <p className="acc-kicker dark">Help center</p>
        <h2 style={{ marginTop: 0 }}>Guides</h2>
        <div className="acc-help-list">
          {(
            [
              ["how", t("account.guideHow")],
              ["escrow", t("account.guideEscrow")],
              ["fees", t("account.guideFees")],
              ["rules", t("account.guideRules")],
              ["chats", t("account.guideChats")],
              ["help", t("account.guideHelp")],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`acc-help-row ${panel === id ? "on" : ""}`}
              onClick={() => setPanel(panel === id ? "" : id)}
            >
              <span>{label}</span>
              <span aria-hidden>›</span>
            </button>
          ))}
        </div>
      </div>

      <button className="acc-logout" type="button" onClick={() => logout()}>
        {t("nav.logout")}
      </button>

      {panel === "notes" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Notifications</h3>
          {deposits.slice(0, 5).map((d) => (
            <p key={d.id} className="sm">
              Deposit {money(d.amount)} · {d.status}
            </p>
          ))}
          {!deposits.length ? <p className="sm mut">No wallet alerts yet.</p> : null}
          <Link href="/deals">Open my deals</Link>
        </div>
      ) : null}
      {panel === "help" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Help and support</h3>
          <p className="sm">Chat goes straight to escrow. No seller is in that room.</p>
          <Link className="btn s" href="/help">Open help</Link>
        </div>
      ) : null}
      {panel === "settings" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Settings</h3>
          <div className="notif-prefs" style={{ marginBottom: 18 }}>
            <p className="notif-prefs-label">{t("notif.prefsTitle")}</p>
            <p className="sm mut">{t("notif.prefsHint")}</p>
            <div className="notif-pref-row" role="radiogroup" aria-label={t("notif.prefsTitle")}>
              <button
                type="button"
                role="radio"
                aria-checked={(user.notifyOnlineStyle || "onscreen") === "onscreen"}
                className={(user.notifyOnlineStyle || "onscreen") === "onscreen" ? "on" : ""}
                onClick={async () => {
                  try {
                    const d = await api<{ user: typeof user }>("/api/notifications", {
                      method: "POST",
                      json: {
                        action: "prefs",
                        notifyOnlineStyle: "onscreen",
                        notifySound: user.notifySound !== false,
                      },
                    });
                    if (d.user) setUser(d.user);
                    setMsg(t("account.saved"));
                  } catch (ex) {
                    setErr(ex instanceof Error ? ex.message : "Failed");
                  }
                }}
              >
                <b>{t("notif.styleOnscreen")}</b>
                <span>{t("notif.styleOnscreenHint")}</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={user.notifyOnlineStyle === "inbox_only"}
                className={user.notifyOnlineStyle === "inbox_only" ? "on" : ""}
                onClick={async () => {
                  try {
                    const d = await api<{ user: typeof user }>("/api/notifications", {
                      method: "POST",
                      json: {
                        action: "prefs",
                        notifyOnlineStyle: "inbox_only",
                        notifySound: false,
                      },
                    });
                    if (d.user) setUser(d.user);
                    setMsg(t("account.saved"));
                  } catch (ex) {
                    setErr(ex instanceof Error ? ex.message : "Failed");
                  }
                }}
              >
                <b>{t("notif.styleInbox")}</b>
                <span>{t("notif.styleInboxHint")}</span>
              </button>
            </div>
            <label className="notif-sound">
              <input
                type="checkbox"
                checked={
                  user.notifySound !== false &&
                  (user.notifyOnlineStyle || "onscreen") === "onscreen"
                }
                disabled={user.notifyOnlineStyle === "inbox_only"}
                onChange={async (e) => {
                  try {
                    const d = await api<{ user: typeof user }>("/api/notifications", {
                      method: "POST",
                      json: {
                        action: "prefs",
                        notifyOnlineStyle: user.notifyOnlineStyle || "onscreen",
                        notifySound: e.target.checked,
                      },
                    });
                    if (d.user) setUser(d.user);
                    setMsg(t("account.saved"));
                  } catch (ex) {
                    setErr(ex instanceof Error ? ex.message : "Failed");
                  }
                }}
              />
              <span>{t("notif.soundToggle")}</span>
            </label>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErr("");
              setMsg("");
              try {
                const d = await api<{ message: string }>("/api/account/password", {
                  method: "POST",
                  json: { current: currentPw, next: nextPw },
                });
                setMsg(d.message);
                setCurrentPw("");
                setNextPw("");
              } catch (ex) {
                setErr(ex instanceof Error ? ex.message : "Failed");
              }
            }}
          >
            <label>{t("account.currentPassword")}</label>
            <input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
            <label>{t("account.newPassword")}</label>
            <input type="password" value={nextPw} onChange={(e) => setNextPw(e.target.value)} />
            <button className="btn" type="submit" style={{ marginTop: 10 }}>{t("account.updatePassword")}</button>
          </form>
          <form
            style={{ marginTop: 16 }}
            onSubmit={async (e) => {
              e.preventDefault();
              setErr("");
              setMsg("");
              setFreshCode("");
              try {
                const d = await api<{ backupCode: string }>("/api/account/backup-code", {
                  method: "POST",
                  json: { password: backupPw },
                });
                setFreshCode(d.backupCode);
                setBackupPw("");
                setMsg(t("account.backupReady"));
              } catch (ex) {
                setErr(ex instanceof Error ? ex.message : "Failed");
              }
            }}
          >
            <label>{t("auth.newBackup")}</label>
            <p className="sm mut">{t("auth.backupHint")}</p>
            <input
              type="password"
              value={backupPw}
              onChange={(e) => setBackupPw(e.target.value)}
              placeholder={t("account.currentPassword")}
            />
            <button className="btn o" type="submit" style={{ marginTop: 10 }}>
              {t("auth.newBackup")}
            </button>
            {freshCode ? <p className="backup-code">{freshCode}</p> : null}
          </form>
          <p style={{ marginTop: 14 }}>
            <Link href="/privacy">Terms and privacy</Link>
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!confirm(t("account.deleteConfirm"))) return;
              setErr("");
              try {
                await api("/api/account/delete", {
                  method: "POST",
                  json: { password: deletePw },
                });
                setUser(null);
              } catch (ex) {
                setErr(ex instanceof Error ? ex.message : "Failed");
              }
            }}
          >
            <label>{t("account.deleteAccount")}</label>
            <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} placeholder={t("account.password")} />
            <button className="btn d" type="submit" style={{ marginTop: 10 }}>{t("account.deleteAccount")}</button>
          </form>
        </div>
      ) : null}
      {panel === "how" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>How to use SocialsFlip</h3>
          <ol>
            <li>Pick an account or freelance service.</li>
            <li>Choose quantity, then pay escrow with USDT or your wallet balance.</li>
            <li>Chat stays open until the seller delivers and you confirm.</li>
          </ol>
        </div>
      ) : null}
      {panel === "escrow" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>How escrow works</h3>
          <p>The buyer pays SocialsFlip, not the seller. Funds stay held until delivery is confirmed. Admin can hold, refund, or complete the deal.</p>
        </div>
      ) : null}
      {panel === "fees" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Fee and trust</h3>
          <p>Every order adds a 5% escrow fee to the listing price. The buyer pays that total. A seller’s trust percent follows their star rating. Under 80% the profile shows a warning.</p>
        </div>
      ) : null}
      {panel === "rules" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Rules and safety</h3>
          <p>Pay only the escrow wallets. Do not send USDT on the wrong network. Keep transfer emails and delivery notes inside the deal.</p>
        </div>
      ) : null}
      {panel === "chats" ? (
        <div className="card hl-card" style={{ marginTop: 12 }}>
          <h3>Chat previews</h3>
          <p className="sm mut">Escrow stays open for buyers and sellers.</p>
          <StartEscrowChat />
          {[...chats.filter((c) => c.kind !== "escrow").slice(0, 6), ...chats.filter((c) => c.kind === "escrow" && c.id > 0)].map((c) => (
            <p key={`${c.source}-${c.id}`} className="sm">
              <Link href={c.source === "deal" ? `/deal/${c.id}` : c.id ? `/chat/${c.id}` : "/chats"}>
                <b>{c.kind === "escrow" ? "⚖ Chat with Escrow" : c.title}</b>
              </Link>
              <br />
              <span className="mut">{c.preview || c.subject}</span>
            </p>
          ))}
          {!chats.length ? <p className="sm mut">No chats yet.</p> : null}
        </div>
      ) : null}
    </section>
  );
}

export default function AccountPage() {
  const { t } = useLang();
  return (
    <Suspense fallback={<p className="sec mut">{t("common.loading")}</p>}>
      <AccountInner />
    </Suspense>
  );
}
