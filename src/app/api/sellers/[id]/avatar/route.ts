import { NextResponse } from "next/server";
import { readStore } from "@/lib/db";
import { avatarDataUrl } from "@/lib/placeholders";
import { parseListingDataUrl } from "@/lib/listing-cover-store";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sellerId = Number(id);
  if (!Number.isFinite(sellerId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const store = await readStore();
  const user = store.users.find((u) => u.id === sellerId);
  if (!user || !user.active) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const raw = (user.avatarUrl || "").trim();

  if (/^https?:\/\//i.test(raw)) {
    return NextResponse.redirect(raw, 302);
  }

  const source =
    raw.startsWith("data:image/")
      ? raw
      : avatarDataUrl(user.name || "Seller", !!user.verified);

  const parsed = parseListingDataUrl(source);
  if (!parsed) {
    return NextResponse.json({ error: "Bad image" }, { status: 500 });
  }

  const bytes = new Uint8Array(parsed.body);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": parsed.mime,
      "Cache-Control":
        "public, max-age=60, s-maxage=60, stale-while-revalidate=600",
      "Content-Length": String(bytes.byteLength),
      "X-Robots-Tag": "noindex",
    },
  });
}
