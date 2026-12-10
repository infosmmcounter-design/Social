import { NextResponse } from "next/server";
import {
  readStore,
  updateStore,
  nextId,
  publicListing,
  publicUser,
  publicSellerCard,
  isDummySeller,
} from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isFreelanceCategory, type Category } from "@/lib/types";
import { localeFromRequest } from "@/lib/i18n/api-locale";
import { localizeListing, localizeSeller } from "@/lib/i18n/content";
import { compareListings } from "@/lib/listing-rank";
import { normalizeSeoTags } from "@/lib/seo-tags";
import {
  persistListingGalleryImages,
  saveListingCover,
  STORED_COVER_MARKER,
  validateListingCoverDataUrl,
} from "@/lib/listing-cover-store";
import { DEFAULT_LISTING_PAGE_SIZE } from "@/lib/listing-page-size";

async function readJsonBody(req: Request) {
  try {
    return { ok: true as const, body: await req.json() };
  } catch {
    return {
      ok: false as const,
      error:
        "Upload body was invalid or too large. Use photos under 5MB (JPG/PNG/WebP).",
    };
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cat = searchParams.get("cat") || "";
  const q = (searchParams.get("q") || "").toLowerCase();
  const sort = searchParams.get("sort") || "newest";
  const sellerId = searchParams.get("sellerId");
  const mine = searchParams.get("mine") === "1";
  const admin = searchParams.get("admin") === "1";
  // type=account | service | tool | freelance (alias of service)
  let type = (searchParams.get("type") || "").toLowerCase();
  if (type === "freelance" || type === "gig") type = "service";
  const locale = localeFromRequest(req);
  const lite =
    searchParams.get("lite") === "1" ||
    (!mine && !admin && searchParams.get("lite") !== "0");
  const limitRaw = Number(searchParams.get("limit"));
  const offsetRaw = Number(searchParams.get("offset"));
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.min(48, Math.floor(limitRaw))
      : lite
        ? DEFAULT_LISTING_PAGE_SIZE
        : 0;
  const offset =
    Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;

  const store = await readStore();
  let list = store.listings;
  const dummySellerIds = new Set(
    store.users.filter((u) => isDummySeller(u)).map((u) => u.id)
  );

  if (admin) {
    const auth = await requireUser(["admin"]);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  } else if (mine) {
    const auth = await requireUser(["seller", "admin"]);
    if (auth.error || !auth.user)
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    list = list.filter((l) => l.sellerId === auth.user!.id);
  } else {
    // Public feed: never surface dummy/seed sellers even if rows linger.
    list = list.filter(
      (l) =>
        l.listed &&
        l.status === "approved" &&
        !dummySellerIds.has(l.sellerId)
    );
  }

  if (sellerId) list = list.filter((l) => l.sellerId === Number(sellerId));
  if (cat) list = list.filter((l) => l.cat === cat);
  if (type === "account" || type === "service" || type === "tool") {
    list = list.filter((l) => (l.listingType || "account") === type);
  }
  if (q) {
    list = list.filter((l) =>
      [l.title, l.desc, l.teaser, l.niche, l.cat].join(" ").toLowerCase().includes(q)
    );
  }

  const sellers = Object.fromEntries(
    store.users.map((u) => [
      u.id,
      localizeSeller(lite ? publicSellerCard(u) : publicUser(u), locale),
    ])
  );
  const mode =
    sort === "price_asc" || sort === "price_desc" ? sort : "market";
  const ranked = list
    .map((l) => ({
      ...localizeListing(publicListing(l, admin || mine, { lite }), locale),
      seller: sellers[l.sellerId] || null,
    }))
    .sort((a, b) => compareListings(a, b, mode));

  const total = ranked.length;
  const listings =
    limit > 0 ? ranked.slice(offset, offset + limit) : ranked;
  const hasMore = limit > 0 ? offset + listings.length < total : false;

  return NextResponse.json(
    {
      locale,
      listings,
      total,
      offset,
      limit: limit || total,
      hasMore,
    },
    {
      headers: lite
        ? {
            "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60",
          }
        : undefined,
    }
  );
}

export async function POST(req: Request) {
  const auth = await requireUser(["buyer", "seller", "admin"]);
  if (auth.error || !auth.user)
    return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 });
  }
  const body = parsedBody.body;
  const title = String(body.title || "").trim();
  const price = Number(body.price);
  const privateHandle = String(body.privateHandle || "").trim();
  const handlePublic = !!body.handlePublic;
  if (!title || !price) {
    return NextResponse.json(
      { error: "Title and price are required." },
      { status: 400 }
    );
  }

  const rawImg = String(body.img || "").trim();
  let coverDataUrl: string | null = null;
  if (rawImg.startsWith("data:image/")) {
    const check = validateListingCoverDataUrl(rawImg);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    coverDataUrl = check.dataUrl;
  } else if (rawImg && !/^https?:\/\//i.test(rawImg)) {
    return NextResponse.json(
      { error: "Cover must be an uploaded image (JPG, PNG, or WebP)." },
      { status: 400 }
    );
  }

  const isAdmin = auth.user.role === "admin";
  const sellerBoards = new Set([
    "youtube",
    "instagram",
    "tiktok",
    "facebook",
    "x",
    "freelance",
    "ai",
    "other",
  ]);
  const chosenCat = String(body.cat || "").toLowerCase();
  if (!isAdmin && !sellerBoards.has(chosenCat)) {
    return NextResponse.json(
      { error: "Choose what you are listing." },
      { status: 400 }
    );
  }
  if (!isAdmin) {
    const storeCheck = await readStore();
    const meCheck = storeCheck.users.find((u) => u.id === auth.user!.id);
    if (!meCheck?.verified) {
      return NextResponse.json(
        {
          error:
            "Verify your profile in Account before you can publish a listing.",
        },
        { status: 403 }
      );
    }
  }
  let listingId = 0;
  try {
    await updateStore((data) => {
      const me = data.users.find((u) => u.id === auth.user!.id);
      if (me && me.role === "buyer") me.role = "seller";
      listingId = nextId(data);
      const cat = (chosenCat || "other") as Category;
      // Marker only after cover blob save succeeds (below).
      const img = /^https?:\/\//i.test(rawImg) ? rawImg : "";
      // Gallery data URLs are persisted after create (cover store / gallery slots).
      const images = Array.isArray(body.images)
        ? body.images
            .map((x: unknown) => String(x))
            .filter(
              (x: string) =>
                x &&
                !x.startsWith("data:") &&
                (/^https?:\/\//i.test(x) || x.startsWith("/"))
            )
            .slice(0, 2)
        : [];
      const stock = Math.max(0, Number(body.stock ?? 1));
      const isFreelance = isFreelanceCategory(cat);
      // Never accept freelance/service fields on social or AI boards.
      const listingType = isFreelance
        ? "service"
        : cat === "ai" || cat === "other"
          ? "tool"
          : "account";
      const deliveryDays = isFreelance
        ? Math.min(60, Math.max(1, Math.floor(Number(body.deliveryDays) || 3)))
        : 0;
      const revisions = isFreelance
        ? Math.min(20, Math.max(0, Math.floor(Number(body.revisions) || 1)))
        : 0;
      const allowMonetized = cat === "youtube" || cat === "tiktok";
      const allowAudience = !isFreelance && cat !== "ai";
      const now = new Date().toISOString();
      data.listings.push({
        id: listingId,
        sellerId: isAdmin && body.sellerId ? Number(body.sellerId) : auth.user!.id,
        title,
        cat,
        niche: String(body.niche || ""),
        followers: allowAudience ? String(body.followers || "") : "",
        monetized: allowMonetized ? !!body.monetized : false,
        teaser: String(body.teaser || body.desc || "").slice(0, 180),
        privateHandle: isFreelance ? "" : privateHandle,
        handlePublic: isFreelance ? false : handlePublic && !!privateHandle,
        price,
        desc: String(body.desc || ""),
        img,
        images,
        seoTags: normalizeSeoTags(body.seoTags),
        stock: isFreelance ? 9999 : stock,
        soldCount: Math.max(0, Math.floor(Number(body.soldCount) || 0)),
        listingType,
        deliveryDays,
        revisions,
        status: "approved",
        listed: isAdmin ? !!body.listed : isFreelance || stock > 0,
        createdAt: now,
        updatedAt: now,
      });
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Could not save listing. Try again with a smaller cover photo.",
      },
      { status: 400 }
    );
  }

  if (coverDataUrl && listingId) {
    try {
      await saveListingCover(listingId, coverDataUrl);
      await updateStore((data) => {
        const row = data.listings.find((l) => l.id === listingId);
        if (row) {
          row.img = STORED_COVER_MARKER;
          row.updatedAt = new Date().toISOString();
        }
      });
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : "Listing saved but cover upload failed. Edit the listing and try a smaller photo under 5MB.",
          listingId,
        },
        { status: 400 }
      );
    }
  }

  if (listingId && Array.isArray(body.images)) {
    try {
      const stamp = Date.now().toString(36);
      const images = await persistListingGalleryImages(
        listingId,
        body.images,
        stamp
      );
      await updateStore((data) => {
        const row = data.listings.find((l) => l.id === listingId);
        if (row) {
          row.images = images;
          row.updatedAt = new Date().toISOString();
        }
      });
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : "Listing saved but a gallery photo failed. Edit and try a smaller photo under 5MB.",
          listingId,
        },
        { status: 400 }
      );
    }
  }

  const store = await readStore();
  const listing = store.listings.find((l) => l.id === listingId)!;
  return NextResponse.json({
    listing: publicListing(listing, true),
    message: isAdmin ? "Listing created." : "Your listing is live.",
  });
}

/** Seller/admin update stock (or other own-listing fields). */
export async function PATCH(req: Request) {
  const auth = await requireUser(["seller", "admin"]);
  if (auth.error || !auth.user)
    return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 });
  }
  const body = parsedBody.body;
  const id = Number(body.id);
  if (!id)
    return NextResponse.json({ error: "Listing id required" }, { status: 400 });

  let coverDataUrl: string | null = null;
  if (typeof body.img === "string" && body.img.trim().startsWith("data:image/")) {
    const check = validateListingCoverDataUrl(body.img.trim());
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    coverDataUrl = check.dataUrl;
  }

  try {
    await updateStore((data) => {
      const listing = data.listings.find((l) => l.id === id);
      if (!listing) throw new Error("Listing not found");
      const isAdmin = auth.user!.role === "admin";
      if (!isAdmin && listing.sellerId !== auth.user!.id)
        throw new Error("Forbidden");

      if (body.stock != null) {
        const stock = Number(body.stock);
        if (!(stock >= 0) || !Number.isFinite(stock))
          throw new Error("Stock must be 0 or more");
        listing.stock = Math.floor(stock);
        if (listing.stock > 0 && listing.status === "approved")
          listing.listed = true;
        if (listing.stock <= 0 && (listing.listingType || "account") !== "service")
          listing.listed = false;
      }
      if (typeof body.title === "string" && body.title.trim())
        listing.title = body.title.trim();
      if (body.price != null) {
        const price = Number(body.price);
        if (!(price > 0)) throw new Error("Invalid price");
        listing.price = price;
      }
      if (typeof body.teaser === "string")
        listing.teaser = body.teaser.trim().slice(0, 180);
      if (typeof body.desc === "string") listing.desc = body.desc.trim();
      if (typeof body.niche === "string") listing.niche = body.niche.trim();
      if (typeof body.followers === "string")
        listing.followers = body.followers.trim();
      if (typeof body.monetized === "boolean") listing.monetized = body.monetized;
      if (body.deliveryDays != null && isFreelanceCategory(listing.cat)) {
        listing.deliveryDays = Math.min(
          60,
          Math.max(1, Math.floor(Number(body.deliveryDays) || 3))
        );
      }
      if (body.revisions != null && isFreelanceCategory(listing.cat)) {
        listing.revisions = Math.min(
          20,
          Math.max(0, Math.floor(Number(body.revisions) || 0))
        );
      }
      if (!coverDataUrl && typeof body.img === "string" && body.img.trim()) {
        const img = body.img.trim();
        if (/^https?:\/\//i.test(img)) {
          listing.img = img;
          listing.updatedAt = new Date().toISOString();
        }
      }
      if (typeof body.handlePublic === "boolean") {
        listing.handlePublic = body.handlePublic;
      }
      if (typeof body.privateHandle === "string") {
        listing.privateHandle = body.privateHandle.trim();
      }
      if (typeof body.listed === "boolean" && listing.status === "approved") {
        listing.listed = body.listed;
      }
      if (body.seoTags != null) {
        listing.seoTags = normalizeSeoTags(body.seoTags);
      }
      if (
        body.stock != null ||
        body.title ||
        body.price != null ||
        body.teaser != null ||
        body.desc != null ||
        body.seoTags != null
      ) {
        listing.updatedAt = listing.updatedAt || new Date().toISOString();
      }
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 }
    );
  }

  if (coverDataUrl) {
    try {
      await saveListingCover(id, coverDataUrl);
      await updateStore((data) => {
        const row = data.listings.find((l) => l.id === id);
        if (row) {
          row.img = STORED_COVER_MARKER;
          row.updatedAt = new Date().toISOString();
        }
      });
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : "Could not save cover photo. Try a smaller JPG under 5MB.",
        },
        { status: 400 }
      );
    }
  }

  if (Array.isArray(body.images)) {
    try {
      const stamp = Date.now().toString(36);
      const images = await persistListingGalleryImages(id, body.images, stamp);
      await updateStore((data) => {
        const row = data.listings.find((l) => l.id === id);
        if (row) {
          row.images = images;
          row.updatedAt = new Date().toISOString();
        }
      });
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : "Could not save gallery photo. Try a smaller JPG under 5MB.",
        },
        { status: 400 }
      );
    }
  }

  const store = await readStore();
  const listing = store.listings.find((l) => l.id === id)!;
  return NextResponse.json({ listing: publicListing(listing, true) });
}
