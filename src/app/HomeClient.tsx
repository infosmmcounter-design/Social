"use client";

import { useEffect, useMemo, useState } from "react";
import { ListingCard } from "@/components/ListingCard";
import { CatIcon } from "@/components/Icons";
import { VerifiedTick } from "@/components/VerifiedTick";
import { useLang } from "@/components/LanguageProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { api } from "@/lib/api";
import { stars } from "@/lib/constants";
import { CATEGORIES } from "@/lib/types";
import { CATEGORY_BLURB_KEYS } from "@/lib/category-blurbs";
import { CategoryFilters, type MonetizedFilter } from "@/components/CategoryFilters";
import { BrandLoader } from "@/components/BrandLoader";
import { filtersForCategory } from "@/lib/category-filters";
import { compareListings } from "@/lib/listing-rank";
import {
  DEFAULT_LISTING_PAGE_SIZE,
  LISTING_PAGE_SIZES,
  type ListingPageSize,
} from "@/lib/listing-page-size";
import type { MsgKey } from "@/lib/i18n/messages";
import type { TrustStats } from "@/lib/home-data";

type Listing = {
  id: number;
  title: string;
  cat: string;
  price: number;
  img?: string;
  followers?: string;
  monetized?: boolean;
  stock?: number;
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

type Seller = {
  id: number;
  name: string;
  country: string;
  bio: string;
  verified: boolean;
  official: boolean;
  rating: number;
  reviewCount: number;
  avatarUrl: string;
  listingCount: number;
};

type SortKey = "recommended" | "newest" | "price_asc" | "price_desc";
type ViewMode = "listings" | "sellers";

export function HomeClient({
  initialListings,
  initialSellers,
  trust,
}: {
  initialListings: Listing[];
  initialSellers: Seller[];
  trust: TrustStats;
}) {
  const { t, locale } = useLang();
  // Ignore SSR/offline seed props — only real API rows may paint as cards.
  void initialListings;
  void initialSellers;
  const [listings, setListings] = useState<Listing[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [feePct, setFeePct] = useState(trust.feePercent);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [view, setView] = useState<ViewMode>("listings");
  const [monetized, setMonetized] = useState<MonetizedFilter>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minFollowers, setMinFollowers] = useState("");
  const [loadingListings, setLoadingListings] = useState(true);
  const [pageSize, setPageSize] = useState<ListingPageSize>(DEFAULT_LISTING_PAGE_SIZE);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setFeePct(trust.feePercent);
  }, [trust.feePercent]);

  useEffect(() => {
    let alive = true;
    api<{ fee?: number }>("/api/settings/public")
      .then((d) => {
        if (!alive) return;
        if (typeof d.fee === "number" && Number.isFinite(d.fee)) setFeePct(d.fee);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "sellers") setView("sellers");
      const c = params.get("cat");
      if (c) setCat(c);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setPage(1);
  }, [locale, cat, q, sort, pageSize]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    params.set("lang", locale);
    params.set("lite", "1");
    params.set("limit", String(pageSize));
    params.set("offset", String((page - 1) * pageSize));
    params.set("sort", sort === "recommended" ? "newest" : sort);
    if (cat) params.set("cat", cat);
    if (q.trim()) params.set("q", q.trim());
    setLoadingListings(true);
    setListings([]);
    api<{ listings: Listing[]; hasMore?: boolean; total?: number }>(
      `/api/listings?${params}`
    )
      .then((d) => {
        if (cancelled) return;
        setListings(d.listings || []);
        setTotal(
          typeof d.total === "number"
            ? d.total
            : (d.listings || []).length + ((page - 1) * pageSize)
        );
        setLoadingListings(false);
      })
      .catch(() => {
        if (cancelled) return;
        setListings([]);
        setTotal(0);
        setLoadingListings(false);
      });
    api<{ sellers: Seller[] }>(`/api/sellers?lang=${encodeURIComponent(locale)}`)
      .then((d) => {
        if (!cancelled) setSellers(d.sellers);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [locale, cat, q, sort, page, pageSize]);

  const counts = Object.fromEntries(
    CATEGORIES.map(([k]) => [k, listings.filter((l) => l.cat === k).length])
  );

  const filtered = useMemo(() => {
    let list = listings;
    if (cat) list = list.filter((l) => l.cat === cat);
    if (q.trim()) {
      const qq = q.trim().toLowerCase();
      list = list.filter((l) =>
        [l.title, l.cat, l.niche || "", l.seller?.name || ""]
          .join(" ")
          .toLowerCase()
          .includes(qq)
      );
    }
    const spec = filtersForCategory(cat);
    if (spec?.monetized) {
      if (monetized === "yes") list = list.filter((l) => l.monetized);
      if (monetized === "no") list = list.filter((l) => !l.monetized);
    }
    const minP = Number(minPrice);
    const maxP = Number(maxPrice);
    if (spec?.price && minPrice && !Number.isNaN(minP)) {
      list = list.filter((l) => l.price >= minP);
    }
    if (spec?.price && maxPrice && !Number.isNaN(maxP)) {
      list = list.filter((l) => l.price <= maxP);
    }
    const minF = Number(minFollowers);
    if (spec?.audience && minFollowers && !Number.isNaN(minF)) {
      list = list.filter((l) => {
        const n = Number(String(l.followers || "").replace(/[^0-9.]/g, ""));
        return n >= minF;
      });
    }
    const mode = sort === "price_asc" || sort === "price_desc" ? sort : "market";
    list = [...list].sort((a, b) => compareListings(a, b, mode));
    return list;
  }, [listings, cat, q, sort, monetized, minPrice, maxPrice, minFollowers]);

  const activeBlurb = cat
    ? t(CATEGORY_BLURB_KEYS[cat as keyof typeof CATEGORY_BLURB_KEYS])
    : null;

  const trustCells = [
    {
      label: t("home.trustDeals"),
      value: trust.completedDeals.toLocaleString(),
    },
    {
      label: t("home.trustProtected"),
      value: `${trust.protectedUsdt.toLocaleString()} USDT`,
    },
    {
      label: t("home.trustFee"),
      value: `${feePct}%`,
    },
    {
      label: t("home.trustDispute"),
      value: `${trust.disputeDays}d`,
    },
    {
      label: t("home.trustSellers"),
      value: trust.verifiedSellers.toLocaleString(),
    },
    {
      label: t("home.trustListings"),
      value: trust.liveListings.toLocaleString(),
    },
  ];

  useEffect(() => {
    document.documentElement.classList.add("page-home");
    return () => document.documentElement.classList.remove("page-home");
  }, []);

  return (
    <div className="home-lux">
      <div className="home-hero-band">
        <section className="hero hero-home hero-lux">
          <div className="hero-lux-grid">
            <div className="hero-inner">
              <p className="hero-kicker">{t("home.kicker")}</p>
              <h1>{t("home.headline")}</h1>
              <div className="hero-sub-row">
                <p className="hero-sub">{t("home.sub")}</p>
                <div className="usdt-coin usdt-coin-live hero-usdt" aria-hidden>
                  <span>₮</span>
                  <small>USDT</small>
                </div>
              </div>

              <div className="sbox sbox-lux">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M16.5 16.5L21 21" />
                </svg>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("home.search")}
                  aria-label={t("home.search")}
                />
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    setView("listings");
                    document.getElementById("browse")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {t("home.searchBtn")}
                </button>
              </div>

              <div className="row hero-cta-row">
                <Link className="btn hero-sell" href="/dashboard/seller">
                  {t("home.sellPath")}
                </Link>
                <Link className="btn o hero-explore" href="/listings">
                  {t("home.buyPath")}
                </Link>
              </div>
            </div>
            <div className="hero-mark" aria-hidden>
              <HeroShield />
            </div>
          </div>
        </section>
      </div>

      <section className="sec escrow-lux" aria-label={t("home.escrowBandAria")}>
        <div className="escrow-lux-card">
          <div className="escrow-lux-head">
            <span className="escrow-lux-icon" aria-hidden>
              <LockIcon />
            </span>
            <div>
              <h2>{t("home.escrowBandTitle")}</h2>
              <p>{t("home.escrowBandBody")}</p>
            </div>
          </div>
          <ul className="escrow-lux-features">
            <li>
              <span aria-hidden>
                <LockIcon />
              </span>
              <span>{t("home.escrowLock")}</span>
            </li>
            <li>
              <span className="escrow-usdt" aria-hidden>
                ₮
              </span>
              <span>{t("home.escrowUsdt")}</span>
            </li>
            <li>
              <span aria-hidden>
                <SupportIcon />
              </span>
              <span>{t("home.escrowSupport")}</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="sec" id="browse">
        <div className="home-sec-head">
          <h2>{t("home.categories")}</h2>
          <p className="sm mut cat-blurb">
            {activeBlurb || t("home.browseHint")}
          </p>
        </div>

        <LiveCategoryRail
          cat={cat}
          counts={counts}
          onPick={(next) => {
            setCat(next);
            setMonetized("all");
            setMinPrice("");
            setMaxPrice("");
            setMinFollowers("");
            setView("listings");
          }}
        />

        <div className="home-sec-head" style={{ marginTop: 28 }}>
          <h2>
            {cat
              ? t(`cat.${cat}` as MsgKey)
              : sort === "recommended"
                ? t("home.recommended")
                : t("home.browse")}
          </h2>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={`chip ${view === "listings" ? "on" : ""}`}
              onClick={() => setView("listings")}
            >
              {t("home.listings")}
            </button>
            <button
              type="button"
              className={`chip ${view === "sellers" ? "on" : ""}`}
              onClick={() => setView("sellers")}
            >
              {t("home.sellers")}
            </button>
          </div>
        </div>

        {view === "listings" ? (
          <>
            <div className="filter-bar filter-bar-sort">
              <select
                className="sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort"
              >
                <option value="recommended">{t("home.sortRecommended")}</option>
                <option value="newest">{t("home.newest")}</option>
                <option value="price_asc">{t("home.priceAsc")}</option>
                <option value="price_desc">{t("home.priceDesc")}</option>
              </select>
            </div>
            <CategoryFilters
              cat={cat}
              monetized={monetized}
              onMonetized={setMonetized}
              minPrice={minPrice}
              maxPrice={maxPrice}
              minAudience={minFollowers}
              onMinPrice={setMinPrice}
              onMaxPrice={setMaxPrice}
              onMinAudience={setMinFollowers}
            />

            <div className="listing-grid" style={{ marginTop: 14 }}>
              {loadingListings ? (
                <div style={{ gridColumn: "1 / -1" }}>
                  <BrandLoader label={t("common.loading")} />
                </div>
              ) : null}
              {!loadingListings
                ? filtered.map((l) => (
                    <ListingCard key={l.id} listing={l} feePct={feePct} />
                  ))
                : null}
              {!loadingListings && !filtered.length ? (
                <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
                  <strong>{t("home.noListings")}</strong>
                  <p className="sm mut">{t("home.emptyHint")}</p>
                  {cat ? (
                    <button type="button" className="btn s" onClick={() => setCat("")}>
                      {t("home.viewAll")}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            {!loadingListings && total > 0 ? (
              <div className="listing-pager" role="navigation" aria-label="Listings pages">
                <label className="listing-pager-size">
                  <span className="sm mut">{t("listing.pageSize")}</span>
                  <select
                    className="sort-select"
                    value={pageSize}
                    onChange={(e) =>
                      setPageSize(Number(e.target.value) as ListingPageSize)
                    }
                    aria-label={t("listing.pageSize")}
                  >
                    {LISTING_PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="sm mut listing-pager-status">
                  {t("listing.pageOf")
                    .replace("{page}", String(page))
                    .replace(
                      "{pages}",
                      String(Math.max(1, Math.ceil(total / pageSize)))
                    )}
                </p>
                <div className="listing-pager-btns">
                  <button
                    type="button"
                    className="btn s o"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    {t("listing.prevPage")}
                  </button>
                  <button
                    type="button"
                    className="btn s"
                    disabled={page * pageSize >= total}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t("listing.nextPage")}
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="seller-grid" id="sellers" style={{ marginTop: 14 }}>
            {sellers.map((s) => (
              <Link key={s.id} className="seller-tile" href={`/seller/${s.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="seller-av" src={s.avatarUrl} alt="" />
                <div>
                  <strong>
                    {s.name}
                    {s.verified ? <VerifiedTick size={15} /> : null}
                  </strong>
                  <p className="sm mut" style={{ margin: "2px 0 0" }}>
                    {s.official ? t("card.official") : s.country || t("card.seller")} ·{" "}
                    {s.listingCount}{" "}
                    {s.listingCount === 1 ? t("card.listing") : t("card.listings")}
                  </p>
                  <p className="sm" style={{ margin: "4px 0 0" }}>
                    {s.reviewCount ? (
                      <>
                        <span className="star">{stars(s.rating)}</span>{" "}
                        {s.rating.toFixed(1)} ({s.reviewCount})
                      </>
                    ) : (
                      <span className="mut">{t("card.noReviews")}</span>
                    )}
                  </p>
                </div>
              </Link>
            ))}
            {!sellers.length ? <p className="mut">{t("home.noSellers")}</p> : null}
          </div>
        )}
      </section>

      <section className="sec deal-how">
        <h2>{t("home.dealTitle")}</h2>
        <div className="deal-steps deal-steps-3">
          {(
            [
              ["01", "home.deal1", "home.deal1d"],
              ["02", "home.deal2", "home.deal2d"],
              ["03", "home.deal3", "home.deal3d"],
            ] as const
          ).map(([n, title, body]) => (
            <article key={n} className="deal-step">
              <span className="deal-n">{n}</span>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sec trust-strip" aria-label={t("home.trustTitle")}>
        <h2 className="trust-title">{t("home.trustTitle")}</h2>
        <div className="trust-grid">
          {trustCells.map((cell) => (
            <div key={cell.label} className="trust-cell">
              <strong>{cell.value}</strong>
              <span>{cell.label}</span>
            </div>
          ))}
        </div>
        <p className="sm mut trust-note">{t("home.trustNote")}</p>
      </section>

      <section className="sec support-promise" aria-label={t("home.supportTitle")}>
        <div className="support-promise-inner">
          <div>
            <h2>{t("home.supportTitle")}</h2>
            <p>{t("home.supportBody")}</p>
          </div>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            <Link className="btn" href="/help">
              {t("home.supportChat")}
            </Link>
            <Link className="btn o" href="/contact">
              {t("nav.contact")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function LiveCategoryRail({
  cat,
  counts,
  onPick,
}: {
  cat: string;
  counts: Record<string, number>;
  onPick: (next: string) => void;
}) {
  const { t } = useLang();

  const boards = useMemo(
    () => [
      { key: "", label: t("home.all"), icon: "" as string },
      ...CATEGORIES.map(([k]) => ({
        key: k,
        label: t(`cat.${k}` as MsgKey),
        icon: k,
      })),
    ],
    [t]
  );

  return (
    <div className="cat-live" aria-label={t("home.categories")}>
      <div className="cat-live-viewport">
        <div className="cat-live-set">
          {boards.map((b) => {
            const on = cat === b.key;
            const count = b.key ? counts[b.key] || 0 : listingsTotal(counts);
            return (
              <button
                key={b.key || "all"}
                type="button"
                className={`cat-circle cat-circle-${b.key || "all"} ${on ? "on" : ""}`}
                aria-pressed={on}
                aria-label={b.label}
                title={
                  b.key
                    ? t(CATEGORY_BLURB_KEYS[b.key as keyof typeof CATEGORY_BLURB_KEYS])
                    : undefined
                }
                onClick={() => onPick(on && b.key ? "" : b.key)}
              >
                <span className="cat-circle-disc" aria-hidden>
                  {b.icon ? (
                    <CatIcon cat={b.icon} size={36} />
                  ) : (
                    <span className="cat-circle-all">✦</span>
                  )}
                </span>
                {count > 0 ? <span className="cat-circle-n">{count}</span> : null}
                <span className="cat-circle-label">{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function listingsTotal(counts: Record<string, number>) {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

function HeroShield() {
  return (
    <svg width="160" height="160" viewBox="0 0 64 64" fill="none" aria-hidden>
      <path
        d="M32 4 54 13v16c0 14-9 24-22 31C19 53 10 43 10 29V13L32 4Z"
        fill="#0A1F1A"
        stroke="#24AE8F"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="20" r="5.2" fill="#24AE8F" />
      <path
        d="M29.2 20.1 31 22l3.8-4.2"
        stroke="#0A1F1A"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g
        transform="translate(17.4 27) scale(1.22)"
        fill="none"
        stroke="#7DDEC4"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m11 17 2 2a1 1 0 1 0 3-3" />
        <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
        <path d="m21 3 1 11h-2" />
        <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
        <path d="M3 4h8" />
      </g>
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 11V8a4 4 0 0 1 8 0v3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3a7 7 0 0 0-7 7v2a3 3 0 0 0 3 3h1v-6H7a5 5 0 0 1 10 0h-2v6h1a3 3 0 0 0 3-3v-2a7 7 0 0 0-7-7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9 19h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
