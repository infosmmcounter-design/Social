import { NextResponse } from "next/server";
import { readStore } from "@/lib/db";
import { listingCoverDataUrl } from "@/lib/placeholders";
import {
  loadListingCover,
  parseListingDataUrl,
  saveListingCover,
  STORED_COVER_MARKER,
} from "@/lib/listing-cover-store";
import { updateStore } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const listingId = Number(id);
  if (!Number.isFinite(listingId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const store = await readStore();
  const listing = store.listings.find((l) => l.id === listingId);
  if (!listing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Prefer dedicated cover blob (keeps main store small).
  const stored = await loadListingCover(listingId);
  if (stored) {
    const inline = (listing.img || "").trim();
    // Cover bytes already externalized — clear leftover inline data URLs so the
    // monolith stops costing Worker CPU on every store parse.
    if (
      inline.startsWith("data:image/") &&
      !inline.startsWith("data:image/svg") &&
      inline.length >= 4000
    ) {
      try {
        await updateStore((data) => {
          const row = data.listings.find((l) => l.id === listingId);
          if (row && (row.img || "").startsWith("data:image/")) {
            row.img = STORED_COVER_MARKER;
            row.updatedAt = new Date().toISOString();
          }
        }, { slimBudget: 8 });
      } catch {
        /* still serve the stored blob */
      }
    }
    const bytes = new Uint8Array(stored.body);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": stored.mime,
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=600",
        "Content-Length": String(bytes.byteLength),
        "X-Robots-Tag": "index, follow, max-image-preview:large",
      },
    });
  }

  const raw = (listing.img || "").trim();

  if (/^https?:\/\//i.test(raw)) {
    return NextResponse.redirect(raw, 302);
  }

  if (raw.startsWith("data:")) {
    const parsed = parseListingDataUrl(raw);
    if (!parsed) {
      return NextResponse.json({ error: "Bad image" }, { status: 500 });
    }
    // Lazy-migrate inline data URLs out of the main store so future saves stay small.
    try {
      await saveListingCover(listingId, raw);
      await updateStore((data) => {
        const row = data.listings.find((l) => l.id === listingId);
        if (row && (row.img || "").startsWith("data:")) {
          row.img = STORED_COVER_MARKER;
          row.updatedAt = new Date().toISOString();
        }
      });
    } catch {
      /* still serve the inline image if migrate fails */
    }
    const bytes = new Uint8Array(parsed.body);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": parsed.mime,
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=600",
        "Content-Length": String(bytes.byteLength),
        "X-Robots-Tag": "index, follow, max-image-preview:large",
      },
    });
  }

  const fallback = listingCoverDataUrl(listing.cat, listing.title);
  const parsed = parseListingDataUrl(fallback);
  if (!parsed) {
    return NextResponse.json({ error: "No image" }, { status: 404 });
  }
  const bytes = new Uint8Array(parsed.body);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": parsed.mime,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "Content-Length": String(bytes.byteLength),
      "X-Robots-Tag": "index, follow, max-image-preview:large",
    },
  });
}
