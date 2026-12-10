"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CatIcon } from "@/components/Icons";
import { BrandLoader } from "@/components/BrandLoader";
import { VerifiedTick } from "@/components/VerifiedTick";
import { StartSellerChat } from "@/components/StartSellerChat";
import { api } from "@/lib/api";
import { money, stars, trustFromRating } from "@/lib/constants";
import { CATEGORIES, isFreelanceCategory } from "@/lib/types";
import { showsMonetized } from "@/lib/category-filters";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LanguageProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { PublicReview } from "@/components/PublicReview";
import { QtyPicker } from "@/components/QtyPicker";
import { withLocalePrefix } from "@/lib/i18n/locale-path";
import { keywordsFor } from "@/lib/i18n/keywords";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, locale } = useLang();
  const router = useRouter();
  const [data, setData] = useState<{
    listing: Record<string, unknown>;
    seller: Record<string, unknown> | null;
    reviews: {
      stars: number;
      who: string;
      date: string;
      text: string;
      locale?: string;
    }[];
    seo?: {
      title?: string;
      description?: string;
      keywords?: string[];
      keywordsAll?: string[];
      image?: string;
      imageAlt?: string;
    };
  } | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [det, setDet] = useState("");
  const [coin, setCoin] = useState("USDT (TRC20)");
  const [payMethod, setPayMethod] = useState<"wallet" | "crypto">("crypto");
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState(0);
  const [feePct, setFeePct] = useState(5);

  useEffect(() => {
    if (user) {
      setEmail(user.email);
      setName(user.name);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    api<{ balance: number }>("/api/wallet")
      .then((d) => setBalance(d.balance || 0))
      .catch(() => setBalance(0));
  }, [user]);

  useEffect(() => {
    api<{
      listing: Record<string, unknown>;
      seller: Record<string, unknown> | null;
      reviews: {
        stars: number;
        who: string;
        date: string;
        text: string;
        locale?: string;
      }[];
      seo?: {
        title: string;
        description: string;
        keywords?: string[];
        keywordsAll?: string[];
        image?: string;
        imageAlt?: string;
      };
      feePct?: number;
    }>(`/api/listings/${id}?lang=${encodeURIComponent(locale)}`)
      .then((d) => {
        setData(d);
        if (typeof d.feePct === "number") setFeePct(d.feePct);
        if (d.seo?.title) document.title = d.seo.title;
        const cat = String((d.listing as { cat?: string }).cat || "");
        const keywordList =
          d.seo?.keywordsAll?.length
            ? d.seo.keywordsAll
            : d.seo?.keywords?.length
              ? d.seo.keywords
              : cat
                ? keywordsFor(locale, cat)
                : [];
        if (keywordList.length) {
          let keys = document.querySelector('meta[name="keywords"]');
          if (!keys) {
            keys = document.createElement("meta");
            keys.setAttribute("name", "keywords");
            document.head.appendChild(keys);
          }
          keys.setAttribute("content", keywordList.join(", "));
        }
        if (d.seo?.description) {
          let meta = document.querySelector('meta[name="description"]');
          if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
          }
          meta.setAttribute("content", d.seo.description);
        }
      })
      .catch(() => {
        setData(null);
        setMissing(true);
      });
  }, [id, locale]);

  if (missing) {
    return (
      <section className="sec">
        <p>This listing could not be loaded.</p>
        <Link className="btn" href="/listings">
          Back to listings
        </Link>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="sec">
        <BrandLoader label={t("common.loading")} />
      </section>
    );
  }
  const l = data.listing as {
    id: number;
    title: string;
    cat: string;
    price: number;
    desc: string;
    teaser: string;
    niche: string;
    followers: string;
    coverUrl?: string;
    imageAlt?: string;
    monetized: boolean;
    img?: string;
    images?: string[];
    stock?: number;
    soldCount?: number;
    soldOut?: boolean;
    listingType?: string;
    isFreelance?: boolean;
    deliveryDays?: number;
    revisions?: number;
    privateHandle: string | null;
    handleHidden: boolean;
    handlePublic?: boolean;
    sellerId: number;
  };
  const s = data.seller as {
    id: number;
    name: string;
    country: string;
    bio: string;
    official?: boolean;
    verified?: boolean;
    rating?: number;
    reviewCount?: number;
    avatarUrl?: string;
  } | null;
  const imageAlt =
    data.seo?.imageAlt ||
    l.imageAlt ||
    `${l.title} — ${keywordsFor(locale, l.cat)[0] || "SocialsFlip"}`;
  const primarySrc = l.coverUrl || l.img || data.seo?.image;
  const gallery = [primarySrc, ...(l.images || [])].filter(
    (src, i, arr) => !!src && arr.indexOf(src) === i
  ) as string[];

  const catName = CATEGORIES.find((c) => c[0] === l.cat)?.[1] || l.cat;
  const freelance = !!(
    isFreelanceCategory(l.cat) ||
    l.isFreelance ||
    l.listingType === "service"
  );
  const available = freelance ? null : Math.max(0, Math.floor(l.stock ?? 1));
  const qtyOver = available !== null && qty > available;
  const line = Math.round(l.price * qty * 100) / 100;
  const fee = Math.round(line * feePct) / 100;
  const total = Math.round((line + fee) * 100) / 100;
  const soldOut =
    !freelance &&
    (l.soldOut || (l.stock !== undefined && l.stock <= 0));
  const sold = l.soldCount ?? 0;

  async function startDeal(payWith?: "wallet") {
    if (qtyOver) {
      setErr(t("listing.qtyOver"));
      return;
    }
    setErr("");
    setBusy(true);
    try {
      const res = await api<{ order: { id: number } }>("/api/orders", {
        method: "POST",
        json: {
          listingId: l.id,
          email,
          name,
          det,
          qty,
          coin,
          paymentMode: "escrow_crypto",
          payWith: payWith || "",
        },
      });
      router.push(
        withLocalePrefix(
          `/deal/${res.order.id}?email=${encodeURIComponent(email)}`,
          locale
        )
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function requestPrivate() {
    setErr("");
    try {
      await api("/api/private-requests", {
        method: "POST",
        json: { listingId: l.id, email, name },
      });
      alert("Private details request sent. Seller/Admin will approve.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <section className="sec">
      <Link className="mut sm" href={`/listings?cat=${l.cat}`}>
        {t("listing.back")} · {catName}
      </Link>
      {!freelance ? (
        <div className={`stock-banner ${soldOut ? "sold" : ""}`}>
          <strong>
            {soldOut
              ? t("common.soldOut")
              : `${l.stock ?? 1} ${t("common.available")}`}
          </strong>
          <span>
            {(l.stock ?? 1) <= 1 && !soldOut
              ? "One account in this listing."
              : "Same details for every unit. Each purchase takes one from stock."}
            {l.followers ? ` · ${l.followers}` : ""}
            {l.monetized ? ` · ${t("card.monetized")}` : ""}
          </span>
        </div>
      ) : null}
      <div
        className="grid"
        style={{
          gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))",
          marginTop: 12,
          alignItems: "start",
        }}
      >
        <div>
          {gallery[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={gallery[0]}
              alt={imageAlt}
              title={imageAlt}
              style={{ width: "100%", borderRadius: 12, marginBottom: 12 }}
            />
          ) : null}
          {gallery.length > 1 ? (
            <div className="row" style={{ marginBottom: 12 }}>
              {gallery.slice(1).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`${imageAlt} (${i + 2})`}
                  title={imageAlt}
                  style={{
                    width: 72,
                    height: 54,
                    objectFit: "cover",
                    borderRadius: 8,
                  }}
                />
              ))}
            </div>
          ) : null}
          <span
            className="pill"
            style={{ display: "inline-flex", gap: 5, alignItems: "center" }}
          >
            <CatIcon cat={l.cat} size={14} />
            {catName}
          </span>{" "}
          {freelance ? (
            <span className="pill g">
              {sold} {t("freelance.sold")}
            </span>
          ) : soldOut ? (
            <span className="pill b">{t("common.soldOut")}</span>
          ) : (
            <span className="pill g">
              {l.stock ?? 1} {t("common.available")}
            </span>
          )}
          <h1 style={{ fontSize: "1.8rem", marginTop: 8 }}>{l.title}</h1>
          {freelance ? (
            <>
              <p className="sm mut">
                <span className="pill w">{t("freelance.badge")}</span>{" "}
                {l.niche ? `${l.niche} · ` : ""}
                {catName}
              </p>
              <div className="row" style={{ gap: 8, marginBottom: 10 }}>
                <span className="pill g">
                  {t("freelance.delivery")}: {l.deliveryDays || 3}{" "}
                  {t("freelance.days")}
                </span>
                <span className="pill">
                  {t("freelance.revisions")}: {l.revisions ?? 1}
                </span>
              </div>
            </>
          ) : (
            <p className="sm mut">
              {l.listingType ? `${l.listingType} · ` : ""}
              {l.niche ? `${l.niche} · ` : ""}
              {l.followers || "—"}
              {showsMonetized(l.cat)
                ? ` · ${l.monetized ? t("card.monetized") : t("card.notMonetized")}`
                : ""}
            </p>
          )}
          <p style={{ whiteSpace: "pre-wrap" }}>{l.desc || l.teaser}</p>
          {!freelance && (l.handleHidden || l.privateHandle) ? (
            <div className="note sm">
              <b>{t("listing.channelUrl")}:</b>{" "}
              {l.handleHidden ? (
                t("listing.privateHidden")
              ) : l.privateHandle?.startsWith("http") ? (
                <a href={l.privateHandle} target="_blank" rel="noreferrer">
                  {l.privateHandle}
                </a>
              ) : (
                l.privateHandle || "—"
              )}
            </div>
          ) : null}
          {!freelance && l.handleHidden ? (
            <button className="btn o s" onClick={requestPrivate}>
              {t("listing.requestPrivate")}
            </button>
          ) : null}
          <div className="card f" style={{ marginTop: 14 }}>
            <div className="row" style={{ gap: 12, alignItems: "center" }}>
              {s?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.avatarUrl}
                  alt=""
                  style={{ width: 48, height: 48, borderRadius: "50%" }}
                />
              ) : null}
              <div>
                <h3 style={{ margin: 0 }}>
                  {s?.official ? "Sold directly by SocialsFlip" : s?.name}
                  {s?.verified ? <VerifiedTick size={16} /> : null}
                </h3>
                <p className="sm mut" style={{ margin: 0 }}>
                  {s?.country}{" "}
                  {s?.reviewCount
                    ? `· ${stars(s.rating || 0)} ${(s.rating || 0).toFixed(1)} (${s.reviewCount}) · Trust ${trustFromRating(s.rating || 0, s.reviewCount).percent}%`
                    : " · New seller"}
                {s?.reviewCount &&
                trustFromRating(s.rating || 0, s.reviewCount).risky ? (
                  <span className="err"> · Risky to deal</span>
                ) : null}
                </p>
              </div>
            </div>
            <p className="sm">{s?.bio}</p>
            {s ? (
              <div className="row" style={{ marginTop: 8 }}>
                <Link className="btn s o" href={`/seller/${s.id}`}>
                  {t("listing.viewSeller")}
                </Link>
                <StartSellerChat
                  sellerId={s.id}
                  sellerName={s.official ? "SocialsFlip" : s.name}
                  listingId={l.id}
                  compact
                />
              </div>
            ) : null}
          </div>
        </div>

        <div className="card">
          <div className="fee-banner">
            <p className="crypto-kicker">{feePct}% escrow fee</p>
            <p className="sm" style={{ margin: "4px 0 0" }}>
              Every deal adds this fee to the listing price. You pay the total.
            </p>
          </div>
          <h2>
            {freelance ? t("freelance.orderGig") : t("listing.startEscrow")}
          </h2>
          <p className="sm mut">{t("listing.guestNote")}</p>
          <div className="note sm">
            {freelance ? (
              <>
                <b>{t("freelance.purchased")}:</b> {sold}{" "}
                {t("freelance.soldTimes")}
                <br />
                {t("freelance.sla")}
                <br />
                <b>{t("freelance.delivery")}:</b> {l.deliveryDays || 3}{" "}
                {t("freelance.days")} · <b>{t("freelance.revisions")}:</b>{" "}
                {l.revisions ?? 1}
              </>
            ) : (
              <>
                <b>{t("listing.stockLabel")}:</b>{" "}
                {soldOut
                  ? t("common.soldOut")
                  : `${l.stock ?? 1} ${t("common.available")}`}
                <br />
                {t("listing.sla")}
              </>
            )}
          </div>
          {soldOut ? (
            <p className="err">{t("common.soldOut")}</p>
          ) : null}
          <label>{t("listing.yourName")}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
          <label>{t("listing.yourEmail")}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <label>
            {freelance ? t("freelance.notes") : t("listing.transferNotes")}
          </label>
          <input
            value={det}
            onChange={(e) => setDet(e.target.value)}
            placeholder={
              freelance
                ? "Links, brief, or files the seller asked for"
                : "Email that should receive the account"
            }
          />

          <QtyPicker
            value={qty}
            onChange={setQty}
            max={available}
            label={t("listing.quantity")}
            overText={t("listing.qtyOver")}
            availableText={
              available === null
                ? undefined
                : `${available} ${t("common.available")}`
            }
          />

          <label>{t("listing.payWith")}</label>
          <div className="pay-choice" role="radiogroup" aria-label="Payment method">
            <button
              type="button"
              role="radio"
              aria-checked={payMethod === "wallet"}
              className={`pay-choice-card wallet ${payMethod === "wallet" ? "on" : ""}`}
              disabled={!user || balance < total}
              onClick={() => setPayMethod("wallet")}
            >
              <b>Pay from wallet</b>
              <span>
                {!user
                  ? "Log in to use balance"
                  : balance < total
                    ? `Need ${money(total)} · you have ${money(balance)}`
                    : `Balance ${money(balance)} · no crypto address`}
              </span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={payMethod === "crypto"}
              className={`pay-choice-card crypto ${payMethod === "crypto" ? "on" : ""}`}
              onClick={() => setPayMethod("crypto")}
            >
              <b>Pay with crypto</b>
              <span>USDT on TRC20 or BEP20 · no timer</span>
            </button>
          </div>

          {payMethod === "crypto" ? (
            <>
              <label>USDT network</label>
              <select value={coin} onChange={(e) => setCoin(e.target.value)}>
                <option value="USDT (TRC20)">USDT (TRC20) — Tron</option>
                <option value="USDT (BEP20)">USDT (BEP20) — BNB Smart Chain</option>
              </select>
              <p className="sm mut">
                Send USDT only on the network you select. Wrong network can lose
                funds. There is no payment countdown.
              </p>
            </>
          ) : (
            <p className="sm mut">
              Wallet payment holds funds in escrow instantly. Crypto address UI is hidden.
            </p>
          )}

          <div className="sum" style={{ marginTop: 12 }}>
            <div>
              <span>
                {t("common.price")} · {money(l.price)} {t("listing.each")} × {qty}
              </span>
              <span>{money(line)}</span>
            </div>
            <div>
              <span>
                {t("common.escrowFee")} ({feePct}%)
              </span>
              <span>{money(fee)}</span>
            </div>
            <div className="t">
              <span>{t("common.total")}</span>
              <span>{money(total)}</span>
            </div>
          </div>
          {err ? <p className="err">{err}</p> : null}
          <button
            className="btn buy-go"
            style={{ width: "100%", marginTop: 10 }}
            disabled={
              busy ||
              soldOut ||
              qtyOver ||
              (payMethod === "wallet" && (!user || balance < total))
            }
            onClick={() => startDeal(payMethod === "wallet" ? "wallet" : undefined)}
          >
            {busy
              ? t("listing.opening")
              : soldOut
                ? t("common.soldOut")
                : payMethod === "wallet"
                  ? `Pay ${money(total)} from wallet`
                  : `${t("listing.buyNow")} · ${money(total)}`}
          </button>
        </div>
      </div>

      <h2 style={{ marginTop: 30 }}>{t("reviews.buyerReviews")}</h2>
      <p className="sm mut">{t("reviews.publicNote")}</p>
      {data.reviews.map((r, i) => (
        <PublicReview key={i} review={r} />
      ))}
      {!data.reviews.length ? (
        <p className="mut">{t("reviews.none")}</p>
      ) : null}
    </section>
  );
}
