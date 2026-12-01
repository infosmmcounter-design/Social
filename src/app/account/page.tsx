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

function exactAmount(d: Deposit) {
  if (!d.expectedMicro) return d.amount.toFixed(2);
  return (Number(d.expectedMicro) / 1_000_000).toFixed(6);
}

type WalletAddr = { asset: string; network: string; address: string; label?: string };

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
  const [amount, setAmount] = useState("");
  const [net, setNet] = useState<"USDT_TRC20" | "USDT_BEP20">("USDT_TRC20");
  const [qr, setQr] = useState("");
  const [depositOpen, setDepositOpen] = useState(false);
  const [sawPending, setSawPending] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());
  const askedVerify = useRef(false);
  const [wallets, setWallets] = useState<WalletAddr[]>([]);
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
  const [copied, setCopied] = useState<"addr" | "amt" | "">("");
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
          ? "Welcome. Your name and username were created from Google. Edit anything below, then save."
          : "Welcome. Your profile is ready. Edit your name or details below anytime."
      );
    }
    api<{ balance: number; deposits: Deposit[]; wallets?: WalletAddr[] }>("/api/wallet")
      .then((d) => {
        setBalance(d.balance);
        setDeposits(d.deposits || []);
        setWallets(d.wallets || []);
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

  // Only treat a pending deposit as "locking" the UI for the selected network —
  // users can freely switch TRC20 ↔ BEP20 and copy the other address.
  const openDep = deposits.find(
    (d) =>
      d.status === "pending" &&
      d.expectedMicro &&
      d.address &&
      (!d.network || d.network === net)
  );
  useEffect(() => {
    if (openDep) setSawPending(true);
  }, [openDep]);
  const openDepId = openDep?.id || 0;
  const selectedWallet = wallets.find((w) => w.asset === net) || null;
  const showAddress = openDep?.address || selectedWallet?.address || "";
  const activeNet = (openDep?.network || net) as "USDT_TRC20" | "USDT_BEP20";
  const isBep = activeNet === "USDT_BEP20";
  const netShort = isBep ? "BEP20" : "TRC20";
  const netLabel = isBep
    ? "USDT · BNB Smart Chain (BEP20)"
    : "USDT · Tron (TRC20)";
  const netDetail = isBep ? "BNB Smart Chain · BSC / BEP20" : "Tron · TRC20";

  function shortAddr(addr: string) {
    const a = (addr || "").trim();
    if (a.length < 16) return a;
    return `${a.slice(0, 8)}…${a.slice(-6)}`;
  }

  useEffect(() => {
    if (!user || !openDepId) return;
    const id = window.setInterval(() => {
      api<{ balance: number; deposits: Deposit[]; wallets?: WalletAddr[] }>("/api/wallet")
        .then((d) => {
          setBalance(d.balance);
          setDeposits(d.deposits || []);
          setWallets(d.wallets || []);
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(id);
  }, [user, openDepId]);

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

  useEffect(() => {
    if (!showAddress || !depositOpen) {
      setQr("");
      return;
    }
    let stop = false;
    import("qrcode").then((QR) =>
      QR.toString(showAddress, { type: "svg", margin: 1, width: 176 }).then((svg) => {
        if (!stop) setQr(svg);
      })
    );
    return () => {
      stop = true;
    };
  }, [showAddress, depositOpen]);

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
      setMsg("Profile photo saved.");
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

  async function deposit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const d = await api<{ message: string }>("/api/wallet", {
        method: "POST",
        json: { amount: Number(amount), network: net },
      });
      setMsg(d.message);
      setAmount("");
      const w = await api<{ balance: number; deposits: Deposit[]; wallets?: WalletAddr[] }>("/api/wallet");
      setWallets(w.wallets || []);
      setBalance(w.balance);
      setDeposits(w.deposits || []);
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
      setErr("Choose a photo of your ID card.");
      return;
    }
    if (file.size > 2_000_000) {
      setErr("Use a photo under 2MB.");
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
      setMsg(d.message || "ID submitted. Verification in progress.");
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
    { href: dashHref, label: "My dashboard", hint: "Orders, listings, and seller tools" },
    ...(isSeller
      ? [
          {
            id: "listings" as const,
            label: "My listings",
            hint: myListings.length
              ? `${myListings.length} live or draft`
              : "Publish and edit your gigs",
          },
        ]
      : []),
    { href: "/deals", label: "My deals", hint: "Escrow rooms and status" },
    {
      id: "verify",
      label: "Verification",
      hint: user.verified
        ? "Verified"
        : user.idStatus === "pending"
          ? "In progress"
          : "Not verified",
      accent: user.verified ? "ok" : "warn",
    },
    { id: "notes", label: "Notifications", hint: "Wallet and deal alerts" },
    { href: "/chats", label: "Chats", hint: "Seller rooms and escrow support" },
    { href: "/help", label: "Help & support", hint: "Talk to SocialsFlip escrow" },
    ...(isSeller
      ? [
          {
            href: publicHref,
            label: "View my public profile",
            hint: "What buyers see on your seller page",
          },
        ]
      : [
          {
            href: "/dashboard/seller",
            label: "Become a seller",
            hint: "List accounts and freelance gigs",
          },
        ]),
    { id: "settings", label: "Settings", hint: "Password, backup code, account" },
  ];

  return (
    <section className="sec account-page account-premium">
      {msg ? <p className="okmsg">{msg}</p> : null}
      {err ? <p className="err">{err}</p> : null}

      <header className="acc-hero">
        <div className="acc-hero-top">
          <label className="acc-av-wrap" title="Change photo">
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
              {user.verified ? " · Verified" : ""}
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
            {editing ? "Close editor" : "Edit profile"}
          </button>
          {isSeller ? (
            <Link className="acc-glass-btn" href={publicHref}>
              View profile
            </Link>
          ) : (
            <Link className="acc-glass-btn" href="/dashboard/seller">
              Start selling
            </Link>
          )}
        </div>
        <button
          type="button"
          className="acc-wallet-strip"
          onClick={() => setDepositOpen(true)}
        >
          <span>
            <b>Wallet</b>
            <small>Add USDT · auto-credit after confirmations</small>
          </span>
          <em>
            {money(balance)} <span aria-hidden>›</span>
          </em>
        </button>
      </header>

      {editing ? (
        <form className="card hl-card acc-edit-card" onSubmit={saveProfile}>
          <p className="acc-kicker dark">Profile editor</p>
          <h2 style={{ marginTop: 0 }}>Edit your public details</h2>
          <label>Profile photo or icon</label>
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
              ? "ID verified"
              : user.idStatus === "pending"
                ? "ID verification in progress"
                : "ID not verified"}
          </li>
        </ul>
      </div>

      <nav className="acc-menu" aria-label="Account menu">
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

      {depositOpen ? (
        <div className="dep-modal" role="dialog" aria-label="Add funds">
          <div className="dep-modal-card dep-premium">
            <div className="dep-premium-head">
              <button type="button" className="btn s o" onClick={() => setDepositOpen(false)}>
                ← Back
              </button>
              <h2>Add funds</h2>
            </div>

            <p className="dep-pick-label">Pick one deposit lane</p>
            <p className="sm mut" style={{ margin: "0 0 10px" }}>
              TRC20 and BEP20 are different doors. Open one lane, copy that address only, then send USDT on that chain.
            </p>
            <div className="dep-lane-pick" role="radiogroup" aria-label="USDT network">
              {(["USDT_TRC20", "USDT_BEP20"] as const).map((asset) => {
                const w = wallets.find((x) => x.asset === asset);
                const on = net === asset;
                const bep = asset === "USDT_BEP20";
                return (
                  <button
                    key={asset}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`dep-lane ${bep ? "bep" : "trc"} ${on ? "on" : ""} ${w?.address ? "" : "off"}`}
                    onClick={() => {
                      if (!w?.address) {
                        setErr(
                          bep
                            ? "BEP20 address is not ready yet. Contact escrow."
                            : "TRC20 address is not ready yet. Contact escrow."
                        );
                        return;
                      }
                      setErr("");
                      setNet(asset);
                      setMsg(
                        bep
                          ? "BEP20 lane open — use the BNB Smart Chain address below."
                          : "TRC20 lane open — use the Tron address below."
                      );
                    }}
                  >
                    <span className="dep-lane-mark" aria-hidden>
                      {bep ? "BSC" : "TRX"}
                    </span>
                    <span className="dep-lane-body">
                      <span className="dep-lane-title">
                        <b>{bep ? "USDT · BEP20" : "USDT · TRC20"}</b>
                        {on ? <em>Active lane</em> : <em className="idle">Tap to open</em>}
                      </span>
                      <span className="dep-lane-chain">
                        {bep ? "BNB Smart Chain only" : "Tron network only"}
                      </span>
                      <code className="dep-lane-addr">
                        {w?.address ? shortAddr(w.address) : "Address not set"}
                      </code>
                    </span>
                  </button>
                );
              })}
            </div>

            {showAddress ? (
              <div className={`dep-stage ${isBep ? "bep" : "trc"}`}>
                <div className="dep-stage-ribbon">
                  <span className="dep-stage-dot" aria-hidden />
                  <div>
                    <strong>{netShort} deposit window</strong>
                    <span>{netDetail} · auto-credit after confirmations</span>
                  </div>
                </div>
                {qr ? (
                  <div className="dep-qr-wrap">
                    <div className="crypto-qr" dangerouslySetInnerHTML={{ __html: qr }} />
                    <span className="sm mut">Scan · {netShort} USDT only</span>
                  </div>
                ) : null}
                <h3>Send USDT here · {netShort}</h3>
                <div className="dep-addr-row">
                  <code className="dep-addr">{showAddress}</code>
                  <button
                    type="button"
                    className={`dep-copy ${isBep ? "bep" : "trc"}`}
                    aria-label={`Copy ${netShort} address`}
                    onClick={async () => {
                      await navigator.clipboard.writeText(showAddress);
                      setCopied("addr");
                      setMsg(`Copied ${netShort} address`);
                      window.setTimeout(() => setCopied(""), 2000);
                    }}
                  >
                    {copied === "addr" ? "✓" : "⧉"}
                  </button>
                </div>
                <button
                  type="button"
                  className={`dep-copy-full ${isBep ? "bep" : "trc"}`}
                  onClick={async () => {
                    await navigator.clipboard.writeText(showAddress);
                    setCopied("addr");
                    setMsg(`Copied ${netShort} address`);
                    window.setTimeout(() => setCopied(""), 2000);
                  }}
                >
                  {copied === "addr" ? `Copied ${netShort} address` : `Copy ${netShort} address`}
                </button>
                <span className={`dep-net-badge ${isBep ? "bep" : "trc"}`}>{netLabel}</span>
              </div>
            ) : (
              <p className="err">
                {isBep ? "BEP20" : "TRC20"} wallet is not ready yet. Try the other network or contact escrow.
              </p>
            )}

            <ul className="dep-tips">
              <li>
                <span className="dep-tip-ico warn" aria-hidden>!</span>
                <span>
                  <b>Only USDT on {netDetail}.</b> Sending on the wrong network (or another coin) can lose the funds.
                </span>
              </li>
              <li>
                <span className="dep-tip-ico zap" aria-hidden>~</span>
                <span>
                  Balance updates automatically after network confirmations — you can close this page after sending.
                </span>
              </li>
              <li>
                <span className="dep-tip-ico lock" aria-hidden>●</span>
                <span>
                  Tap TRC20 or BEP20 above anytime. The address and copy button always match the selected network.
                </span>
              </li>
            </ul>

            {!openDep ? (
              <form className="dep-amount-form" onSubmit={deposit}>
                <label>{t("account.depositAmount")}</label>
                <p className="sm mut">
                  Amount you will send on <b>{netShort}</b> so we can match your transfer.
                </p>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="10"
                  required
                />
                <button className="btn buy-go" type="submit" style={{ marginTop: 12 }}>
                  Watch {netShort} deposit
                </button>
              </form>
            ) : (
              <div className={`dep-watch-card ${isBep ? "bep" : "trc"}`}>
                <p className="sm" style={{ margin: 0 }}>
                  Watching for your USDT on <b>{netShort}</b>. Round amounts like $10 also match when you are the only open deposit on this network.
                </p>
                <div className="dep-exact-row">
                  <div>
                    <span className="sm mut">Best-match amount · {netShort}</span>
                    <p className="dep-exact">{exactAmount(openDep)} USDT</p>
                  </div>
                  <button
                    type="button"
                    className="btn s"
                    onClick={async () => {
                      await navigator.clipboard.writeText(exactAmount(openDep));
                      setCopied("amt");
                      setMsg("Amount copied.");
                      window.setTimeout(() => setCopied(""), 2000);
                    }}
                  >
                    {copied === "amt" ? "Copied" : "Copy amount"}
                  </button>
                </div>
                <p className="sm mut">
                  {openDep.note}
                  {openDep.confirmations ? ` · ${openDep.confirmations} confirmations` : ""}
                </p>
              </div>
            )}

            {sawPending && !openDep ? (
              <p className="okmsg">Deposit received. Your wallet balance is {money(balance)}.</p>
            ) : null}

            <div className="dep-history">
              <h3>Your USDT payments</h3>
              {deposits.slice(0, 6).map((d) => (
                <div key={d.id} className={`dep-history-row ${d.status}`}>
                  <span className="dep-history-ico" aria-hidden>
                    {d.status === "approved" ? "✓" : d.status === "pending" ? "…" : "!"}
                  </span>
                  <div>
                    <b>
                      {d.status === "approved" ? "+" : ""}
                      {money(d.amount)}
                    </b>
                    <span className="sm mut">
                      {new Date(d.createdAt).toLocaleString()} · {d.status}
                      {d.network === "USDT_BEP20" ? " · BEP20" : d.network ? " · TRC20" : ""}
                    </span>
                  </div>
                </div>
              ))}
              {!deposits.length ? <p className="sm mut">No deposits yet.</p> : null}
            </div>

            <p className="dep-support">
              <Link href="/chats?start=escrow">Paid but not added? Contact support</Link>
            </p>
          </div>
        </div>
      ) : null}

      <div className="acc-help-card">
        <p className="acc-kicker dark">Help center</p>
        <h2 style={{ marginTop: 0 }}>Guides</h2>
        <div className="acc-help-list">
          {(
            [
              ["how", "How to use SocialsFlip"],
              ["escrow", "How escrow works"],
              ["fees", "Fees & trust levels"],
              ["rules", "Rules & safety"],
              ["chats", "Chat previews"],
              ["help", "Open help desk"],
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
            <label>Current password</label>
            <input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
            <label>New password</label>
            <input type="password" value={nextPw} onChange={(e) => setNextPw(e.target.value)} />
            <button className="btn" type="submit" style={{ marginTop: 10 }}>Update password</button>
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
                setMsg("New backup code ready. The old code no longer works.");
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
              placeholder="Current password"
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
              if (!confirm("Delete this account?")) return;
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
            <label>Delete account</label>
            <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} placeholder="Password" />
            <button className="btn d" type="submit" style={{ marginTop: 10 }}>Delete account</button>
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
