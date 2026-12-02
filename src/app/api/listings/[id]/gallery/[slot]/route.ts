import { NextResponse } from "next/server";
import { readStore } from "@/lib/db";
import {
  loadListingGallery,
  MAX_GALLERY_SLOTS,
} from "@/lib/listing-cover-store";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; slot: string }> }
) {
  const { id, slot: slotRaw } = await params;
  const listingId = Number(id);
  const slot = Number(slotRaw);
  if (
    !Number.isFinite(listingId) ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= MAX_GALLERY_SLOTS
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const store = await readStore();
  const listing = store.listings.find((l) => l.id === listingId);
  if (!listing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const stored = await loadListingGallery(listingId, slot);
  if (!stored) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const bytes = new Uint8Array(stored.body);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": stored.mime,
      "Cache-Control":
        "public, max-age=60, s-maxage=60, stale-while-revalidate=600",
      "Content-Length": String(bytes.byteLength),
      "X-Robots-Tag": "index, follow, max-image-preview:large",
    },
  });
}
