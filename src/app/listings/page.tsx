"use client";

import { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { useLang } from "@/components/LanguageProvider";
import { api } from "@/lib/api";
import { CATEGORIES } from "@/lib/types";
import { CategoryFilters, type MonetizedFilter } from "@/components/CategoryFilters";
import { BrandLoader } from "@/components/BrandLoader";
import { filtersForCategory } from "@/lib/category-filters";
import { compareListings } from "@/lib/listing-rank";
import type { MsgKey } from "@/lib/i18n/messages";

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
    name: string;
    country?: string;
    official?: boolean;
    verified?: boolean;
    rating?: number;
    reviewCount?: number;
    avatarUrl?: string;
  } | null;
};

const PAGE = 12;

function ListingsInner() {
  const sp = useSearchParams();
  const { t, locale } = useLang();
  const [listings, setListings] = useState<Listing[]>([]);
  const [feePct, setFeePct] = useState(5);
  const [q, setQ] = useState(sp.get("q") || "");
  const [cat, setCat] = useState(sp.get("cat") || "");
  const [sort, setSort] = useState("newest");
  const [monetized, setMonetized] = useState<MonetizedFilter>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minAudience, setMinAudience] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const listingsLenRef = useRef(0);
  listingsLenRef.current = listings.length;

  useEffect(() => {
    api<{ fee?: number }>("/api/settings/public")
      .then((d) => {
        if (typeof d.fee === "number" && Number.isFinite(d.fee)) setFeePct(d.fee);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("cat", cat);
    if (sort) params.set("sort", sort);
    params.set("lang", locale);
    params.set("lite", "1");
    params.set("limit", String(PAGE));
    params.set("offset", "0");
    setLoading(true);
    setHasMore(false);
    loadingMoreRef.current = false;
    api<{ listings: Listing[]; hasMore?: boolean }>(`/api/listings?${params}`)
      .then((d) => {
        if (cancelled) return;
        setListings(d.listings || []);
        setHasMore(!!d.hasMore);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setListings([]);
        setHasMore(false);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q, cat, sort, locale]);

  const loadMoreListings = useCallback(() => {
    if (!hasMore || loading || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("cat", cat);
    if (sort) params.set("sort", sort);
    params.set("lang", locale);
    params.set("lite", "1");
    params.set("limit", String(PAGE));
    params.set("offset", String(listingsLenRef.current));
    api<{ listings: Listing[]; hasMore?: boolean }>(`/api/listings?${params}`)
      .then((d) => {
        setListings((prev) => {
          const seen = new Set(prev.map((l) => l.id));
          return [...prev, ...(d.listings || []).filter((l) => !seen.has(l.id))];
        });
        setHasMore(!!d.hasMore);
      })
      .catch(() => {
        setHasMore(false);
      })
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, [hasMore, loading, q, cat, sort, locale]);

  useEffect(() => {
    if (!hasMore || loading || loadingMoreRef.current) return;
    const timer = window.setTimeout(() => loadMoreListings(), 80);
    return () => window.clearTimeout(timer);
  }, [hasMore, loading, listings.length, q, cat, sort, locale, loadMoreListings]);

  const shown = useMemo(() => {
    const spec = filtersForCategory(cat);
    let list = listings;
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
    const minA = Number(minAudience);
    if (spec?.audience && minAudience && !Number.isNaN(minA)) {
      list = list.filter((l) => {
        const n = Number(String(l.followers || "").replace(/[^\d.]/g, ""));
        return Number.isFinite(n) && n >= minA;
      });
    }
    const mode =
      sort === "price_asc" || sort === "price_desc" ? sort : "market";
    return [...list].sort((a, b) => compareListings(a, b, mode));
  }, [listings, cat, monetized, minPrice, maxPrice, minAudience, sort]);

  const title = useMemo(() => {
    if (cat) return t(`cat.${cat}` as MsgKey);
    return t("home.listings");
  }, [cat, t]);

  return (
    <section className="sec">
      <h1 style={{ fontSize: "1.8rem" }}>{title}</h1>
      {cat === "freelance" ? (
        <p className="mut">{t("listings.freelanceIntro")}</p>
      ) : null}
      <div className="row" style={{ flexWrap: "wrap" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("home.search")}
          style={{ flex: 1, minWidth: 180 }}
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">{t("home.all")}</option>
          {CATEGORIES.map(([k]) => (
            <option key={k} value={k}>
              {t(`cat.${k}` as MsgKey)}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">{t("home.newest")}</option>
          <option value="recommended">{t("home.sortRecommended")}</option>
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
        minAudience={minAudience}
        onMinPrice={setMinPrice}
        onMaxPrice={setMaxPrice}
        onMinAudience={setMinAudience}
      />
      <div className="listing-grid" style={{ marginTop: 16 }}>
        {shown.map((l) => (
          <ListingCard key={l.id} listing={l} feePct={feePct} />
        ))}
        {loading && !shown.length ? (
          <BrandLoader label={t("common.loading")} />
        ) : null}
        {!loading && !shown.length ? (
          <p className="mut" style={{ gridColumn: "1 / -1" }}>
            {t("home.noListings")}
          </p>
        ) : null}
      </div>
      {loadingMore ? (
        <BrandLoader compact label={t("listing.loadingMore")} />
      ) : null}
      {hasMore && !loading && !loadingMore ? (
        <div style={{ marginTop: 12, textAlign: "center" }}>
          <button type="button" className="btn s" onClick={loadMoreListings}>
            {t("listing.loadMore")}
          </button>
        </div>
      ) : null}
    </section>
  );
}

export default function ListingsPage() {
  const { t } = useLang();
  return (
    <Suspense
      fallback={
        <section className="sec">
          <BrandLoader label={t("common.loading")} />
        </section>
      }
    >
      <ListingsInner />
    </Suspense>
  );
}
