"use client";

import { useState } from "react";
import { CatIcon } from "./Icons";
import { VerifiedTick } from "./VerifiedTick";
import { useLang } from "./LanguageProvider";
import { LocaleLink as Link } from "./LocaleLink";
import { ESCROW_FEE_PCT, money } from "@/lib/constants";
import { isFreelanceCategory } from "@/lib/types";
import type { MsgKey } from "@/lib/i18n/messages";

function RatingStar({ size = 12 }: { size?: number }) {
  return (
    <svg
      className="lc-star-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
    >
      <path
        d="M12 2.6l2.7 6.1 6.6.6-5 4.4 1.5 6.4L12 16.8 6.2 20.1 7.7 13.7 2.7 9.3l6.6-.6L12 2.6z"
        fill="currentColor"
      />
    </svg>
  );
}

type Props = {
  listing: {
    id: number;
    title: string;
    cat: string;
    price: number;
    img?: string;
    coverUrl?: string;
    updatedAt?: string;
    monetized?: boolean;
    followers?: string;
    stock?: number;
    soldCount?: number;
    soldOut?: boolean;
    listingType?: string;
    isFreelance?: boolean;
    deliveryDays?: number;
    revisions?: number;
    niche?: string;
    seller?: {
      id?: number;
      name: string;
      country?: string;
      official?: boolean;
      verified?: boolean;
      rating?: number;
      reviewCount?: number;
      avatarUrl?: string;
    } | null;
  };
  /** Live admin escrow fee % — falls back to platform default. */
  feePct?: number;
};

function coverSrc(listing: Props["listing"]) {
  const raw = (listing.coverUrl || listing.img || "").trim();
  if (!raw || raw.startsWith("data:") || raw === "stored" || raw === "stored:v1") {
    const v = encodeURIComponent((listing.updatedAt || String(listing.id)).slice(0, 32));
    return `/api/listings/${listing.id}/cover?v=${v}`;
  }
  if (raw.startsWith("/api/listings/") && !raw.includes("?")) {
    const v = encodeURIComponent((listing.updatedAt || String(listing.id)).slice(0, 32));
    return `${raw}?v=${v}`;
  }
  return raw;
}

function sellerInitial(name: string) {
  const ch = (name || "?").trim().charAt(0);
  return ch ? ch.toUpperCase() : "?";
}

/** Card label: "John Doe" → "John D." (keep single names / brand names intact). */
function shortSellerName(name: string) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const last = parts[parts.length - 1];
  const initial = last.charAt(0);
  if (!initial) return first;
  return `${first} ${initial.toUpperCase()}.`;
}

function sellerAvatarSrc(seller: NonNullable<Props["listing"]["seller"]>) {
  const raw = (seller.avatarUrl || "").trim();
  if (!raw) {
    if (seller.id) return `/api/sellers/${seller.id}/avatar`;
    return "";
  }
  if (raw.startsWith("data:image/") && !raw.startsWith("data:image/svg") && seller.id) {
    // Prefer the feed-safe API URL if a bulky data URL somehow landed in the card.
    return `/api/sellers/${seller.id}/avatar`;
  }
  return raw;
}

export function ListingCard({ listing, feePct }: Props) {
  const { t } = useLang();
  const catKey = `cat.${listing.cat}` as MsgKey;
  const catName = t(catKey) === catKey ? listing.cat : t(catKey);
  const s = listing.seller;
  const fee = Number.isFinite(feePct) && (feePct as number) >= 0 ? (feePct as number) : ESCROW_FEE_PCT;
  const freelance =
    isFreelanceCategory(listing.cat) ||
    listing.isFreelance ||
    listing.listingType === "service";
  const soldOut =
    !freelance &&
    (listing.soldOut || (listing.stock !== undefined && listing.stock <= 0));

  const rawSellerName = s?.official ? "SocialsFlip" : s?.name || t("card.seller");
  const sellerName = s?.official ? rawSellerName : shortSellerName(rawSellerName) || rawSellerName;
  const rating = typeof s?.rating === "number" ? s.rating : 0;
  const reviewCount = typeof s?.reviewCount === "number" ? s.reviewCount : 0;
  const showRating = rating > 0 || reviewCount > 0;
  const avatarSrc = s ? sellerAvatarSrc(s) : "";
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <article className="card lc">
      <Link className="lc-link" href={`/listing/${listing.id}`}>
        <div className="im">
          {listing.img || listing.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverSrc(listing)}
              alt={`${listing.title} — ${catName} for sale on SocialsFlip`}
              title={listing.title}
            />
          ) : (
            <CatIcon cat={listing.cat} size={48} />
          )}
          {!freelance ? (
            <span className={`stock-badge ${soldOut ? "sold" : ""}`}>
              {soldOut
                ? t("common.soldOut")
                : `${listing.stock ?? 1} ${t("common.available")}`}
            </span>
          ) : null}
        </div>
        <div className="bd2">
          <span className="pill" style={{ display: "inline-flex", gap: 5, alignItems: "center" }}>
            <CatIcon cat={listing.cat} size={14} />
            {catName}
          </span>
          <h3>{listing.title}</h3>
          <div className="lc-seller-row">
            <span className="lc-seller-av" aria-hidden>
              {avatarSrc && !avatarFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt=""
                  width={36}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <span>{sellerInitial(sellerName)}</span>
              )}
            </span>
            <div className="lc-seller-meta">
              <p className="sm mut lc-seller" title={rawSellerName}>
                {sellerName}
                {s?.verified ? <VerifiedTick size={12} /> : null}
              </p>
              {showRating ? (
                <p className="lc-seller-rating" title={t("reviews.rating")}>
                  <RatingStar size={12} />
                  <span className="lc-rating-score">
                    {rating > 0 ? rating.toFixed(1) : "—"}
                  </span>
                  {reviewCount > 0 ? (
                    <span className="lc-rating-count">({reviewCount})</span>
                  ) : null}
                </p>
              ) : null}
            </div>
          </div>
          <div className="price">{money(listing.price)}</div>
          <p className="fee-note">
            + {fee}% {t("common.escrowFee")}
          </p>
        </div>
      </Link>
      <div className="lc-foot">
        {soldOut ? (
          <span className="btn buy-go" aria-disabled>
            {t("common.soldOut")}
          </span>
        ) : (
          <Link className="btn buy-go" href={`/listing/${listing.id}`}>
            {t("common.buy")}
          </Link>
        )}
      </div>
    </article>
  );
}
