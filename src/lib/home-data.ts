import {
  readStore,
  publicListing,
  publicSellerCard,
  isDummySeller,
} from "@/lib/db";
import { localizeListing, localizeSeller } from "@/lib/i18n/content";
import type { LocaleCode } from "@/lib/i18n/locales";

export type HomeListing = ReturnType<typeof publicListing> & {
  seller: ReturnType<typeof publicSellerCard> | null;
};

export type TrustStats = {
  completedDeals: number;
  protectedUsdt: number;
  feePercent: number;
  disputeDays: number;
  verifiedSellers: number;
  liveListings: number;
};

function publicSellerIds(store: Awaited<ReturnType<typeof readStore>>) {
  return new Set(
    store.users.filter((u) => !isDummySeller(u)).map((u) => u.id)
  );
}

/** Homepage must not SSR seed/dummy cards — client shows BrandLoader until API. */
export async function getHomeListings(_locale: LocaleCode = "en") {
  return [] as HomeListing[];
}

export async function getHomeSellers(locale: LocaleCode = "en") {
  const store = await readStore();
  const allowed = publicSellerIds(store);
  const counts = new Map<number, number>();
  for (const l of store.listings) {
    if (!allowed.has(l.sellerId)) continue;
    if (l.listed && l.status === "approved") {
      counts.set(l.sellerId, (counts.get(l.sellerId) || 0) + 1);
    }
  }
  return store.users
    .filter(
      (u) =>
        !isDummySeller(u) &&
        (u.role === "seller" || u.role === "admin") &&
        u.active !== false
    )
    .map((u) => ({
      ...localizeSeller(publicSellerCard(u), locale),
      listingCount: counts.get(u.id) || 0,
    }))
    .filter((s) => s.listingCount > 0)
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
}

export async function getTrustStats(): Promise<TrustStats> {
  const store = await readStore();
  const allowed = publicSellerIds(store);
  const done = store.orders.filter(
    (o) => o.status === "completed" || o.status === "release_requested"
  );
  const protectedUsdt = store.orders
    .filter(
      (o) =>
        o.status === "funds_held" ||
        o.status === "credentials_shared" ||
        o.status === "release_requested" ||
        o.status === "completed" ||
        o.status === "disputed"
    )
    .reduce((sum, o) => sum + Number(o.total || o.price || 0), 0);
  const completedFromUsers = store.users.reduce(
    (sum, u) => sum + (u.completedDeals || 0),
    0
  );
  return {
    completedDeals: Math.max(done.length, completedFromUsers),
    protectedUsdt: Math.round(protectedUsdt),
    feePercent: Number(store.settings.fee || 5),
    disputeDays: Number(store.settings.escrowHoldDays || 7),
    verifiedSellers: store.users.filter(
      (u) => !isDummySeller(u) && u.verified && u.role !== "buyer"
    ).length,
    liveListings: store.listings.filter(
      (l) =>
        allowed.has(l.sellerId) && l.listed && l.status === "approved"
    ).length,
  };
}
