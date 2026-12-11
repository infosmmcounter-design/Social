import type { StoreData } from "./types";
import {
  loadListingCover,
  saveListingCover,
  saveListingGallery,
  STORED_COVER_MARKER,
  MAX_GALLERY_SLOTS,
} from "./listing-cover-store";

/** Raster data-URLs above this length burn Worker CPU when the monolith is parsed. */
const HEAVY_DATA_URL = 4_000;

function isHeavyRasterDataUrl(value: string | undefined | null): value is string {
  const v = (value || "").trim();
  if (!v.startsWith("data:image/")) return false;
  if (v.startsWith("data:image/svg")) return false;
  return v.length >= HEAVY_DATA_URL;
}

/**
 * Move a few inline listing photos out of the monolith per request.
 * Budget keeps a single Worker invocation under CPU limits (error 1102).
 * If the cover blob already exists, only clear the inline data URL (cheap).
 */
export async function slimInlineListingMedia(
  data: StoreData,
  budget = 2
): Promise<boolean> {
  let changed = false;
  let used = 0;

  for (const listing of data.listings) {
    if (used >= budget) break;
    const img = (listing.img || "").trim();
    if (isHeavyRasterDataUrl(img)) {
      try {
        const existing = await loadListingCover(listing.id);
        if (!existing) {
          await saveListingCover(listing.id, img);
        }
        listing.img = STORED_COVER_MARKER;
        listing.updatedAt = new Date().toISOString();
        changed = true;
        used += 1;
      } catch {
        /* keep inline; try again next request */
      }
    }

    if (used >= budget) break;
    const images = listing.images || [];
    for (let slot = 0; slot < Math.min(images.length, MAX_GALLERY_SLOTS); slot++) {
      if (used >= budget) break;
      const raw = (images[slot] || "").trim();
      if (!isHeavyRasterDataUrl(raw)) continue;
      try {
        await saveListingGallery(listing.id, slot, raw);
        images[slot] = `/api/listings/${listing.id}/gallery/${slot}`;
        listing.images = images;
        listing.updatedAt = new Date().toISOString();
        changed = true;
        used += 1;
      } catch {
        /* keep inline */
      }
    }
  }

  return changed;
}
