"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { useLang } from "@/components/LanguageProvider";
import { BrandLoader } from "@/components/BrandLoader";
import { api } from "@/lib/api";
import { CATEGORIES } from "@/lib/types";
import { CategoryFilters, type MonetizedFilter } from "@/components/CategoryFilters";
import { filtersForCategory } from "@/lib/category-filters";
import { compareListings } from "@/lib/listing-rank";
import {
  DEFAULT_LISTING_PAGE_SIZE,
  LISTING_PAGE_SIZES,
  type ListingPageSize,
} from "@/lib/listing-page-size";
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
  const [pageSize, setPageSize] = useState<ListingPageSize>(DEFAULT_LISTING_PAGE_SIZE);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api<{ fee?: number }>("/api/settings/public")
      .then((d) => {
        if (typeof d.fee === "number" && Number.isFinite(d.fee)) setFeePct(d.fee);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [q, cat, sort, locale, pageSize]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("cat", cat);
    if (sort) params.set("sort", sort);
    params.set("lang", locale);
    params.set("lite", "1");
    params.set("limit", String(pageSize));
    params.set("offset", String((page - 1) * pageSize));
    setLoading(true);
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
            : (d.listings || []).length + (page - 1) * pageSize
        );
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setListings([]);
        setTotal(0);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q, cat, sort, locale, page, pageSize]);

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

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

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
        {loading ? (
          <div style={{ gridColumn: "1 / -1" }}>
            <BrandLoader label={t("common.loading")} />
          </div>
        ) : null}
        {!loading
          ? shown.map((l) => (
              <ListingCard key={l.id} listing={l} feePct={feePct} />
            ))
          : null}
        {!loading && !shown.length ? (
          <p className="mut" style={{ gridColumn: "1 / -1" }}>
            {t("home.noListings")}
          </p>
        ) : null}
      </div>
      {!loading && total > 0 ? (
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
              .replace("{pages}", String(pageCount))}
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
    </section>
  );
}

export default function ListingsPage() {
  const { t } = useLang();
  return (
    <Suspense
      fallback={
        <div className="sec">
          <BrandLoader label={t("common.loading")} />
        </div>
      }
    >
      <ListingsInner />
    </Suspense>
  );
}
