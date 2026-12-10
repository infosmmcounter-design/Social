/** Marketplace grid page sizes (Featured Listings /browse). */
export const LISTING_PAGE_SIZES = [24, 40, 48] as const;
export type ListingPageSize = (typeof LISTING_PAGE_SIZES)[number];
export const DEFAULT_LISTING_PAGE_SIZE: ListingPageSize = 48;

export function clampListingPageSize(raw: unknown): ListingPageSize {
  const n = Number(raw);
  if (LISTING_PAGE_SIZES.includes(n as ListingPageSize)) {
    return n as ListingPageSize;
  }
  return DEFAULT_LISTING_PAGE_SIZE;
}
