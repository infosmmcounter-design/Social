import { promises as fs } from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

const DATA_DIR = path.join(process.cwd(), "data", "covers");

type CoverPayload = { mime: string; data: string };

function hasDatabase() {
  return !!process.env.DATABASE_URL;
}

function coverKey(listingId: number) {
  return `sf_listing_cover_${listingId}`;
}

/** Extra gallery slots beyond the primary cover (cover + 2 = 3 photos). */
export const MAX_GALLERY_SLOTS = 2;

function galleryKey(listingId: number, slot: number) {
  return `sf_listing_gallery_${listingId}_${slot}`;
}

export function listingGalleryPath(listingId: number, slot: number, version?: string) {
  const v = version ? `?v=${encodeURIComponent(version)}` : "";
  return `/api/listings/${listingId}/gallery/${slot}${v}`;
}

async function ensurePgTable() {
  const sql = neon(process.env.DATABASE_URL!);
  await sql`
    CREATE TABLE IF NOT EXISTS sf_kv (
      key text PRIMARY KEY,
      value jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  return sql;
}

export function parseListingDataUrl(
  dataUrl: string
): { mime: string; body: Buffer } | null {
  const m = dataUrl.match(
    /^data:([^;,]+)?((?:;[^;,=]+=[^;,]+)*)(;base64)?,(.*)$/s
  );
  if (!m) return null;
  const mime = (m[1] || "application/octet-stream").trim();
  const isBase64 = !!m[3];
  const payload = m[4] || "";
  try {
    if (isBase64) return { mime, body: Buffer.from(payload, "base64") };
    return { mime, body: Buffer.from(decodeURIComponent(payload), "utf8") };
  } catch {
    return null;
  }
}

/** Max stored cover size (decoded bytes). */
export const MAX_COVER_BYTES = 180_000;
/** Max data-URL string length accepted from clients. */
export const MAX_COVER_DATA_URL = 260_000;

export function validateListingCoverDataUrl(raw: string): {
  ok: true;
  dataUrl: string;
  mime: string;
  bytes: number;
} | { ok: false; error: string } {
  const dataUrl = (raw || "").trim();
  if (!dataUrl) return { ok: false, error: "Cover image is empty." };
  if (!dataUrl.startsWith("data:image/")) {
    return {
      ok: false,
      error: "Cover must be a JPG, PNG, or WebP image.",
    };
  }
  if (dataUrl.length > MAX_COVER_DATA_URL) {
    return {
      ok: false,
      error:
        "This image is still too large after compress. Please upload a smaller photo under 5MB.",
    };
  }
  const parsed = parseListingDataUrl(dataUrl);
  if (!parsed) {
    return { ok: false, error: "Could not read that cover photo." };
  }
  if (!parsed.mime.startsWith("image/")) {
    return { ok: false, error: "Cover must be an image file." };
  }
  if (parsed.body.byteLength > MAX_COVER_BYTES) {
    return {
      ok: false,
      error: `Cover photo is too large (${Math.round(parsed.body.byteLength / 1024)}KB). Max is ${Math.round(MAX_COVER_BYTES / 1024)}KB after compress.`,
    };
  }
  return {
    ok: true,
    dataUrl,
    mime: parsed.mime,
    bytes: parsed.body.byteLength,
  };
}

export async function saveListingCover(
  listingId: number,
  dataUrl: string
): Promise<void> {
  const checked = validateListingCoverDataUrl(dataUrl);
  if (!checked.ok) throw new Error(checked.error);
  const parsed = parseListingDataUrl(checked.dataUrl)!;
  const payload: CoverPayload = {
    mime: parsed.mime,
    data: parsed.body.toString("base64"),
  };

  if (hasDatabase()) {
    const sql = await ensurePgTable();
    const key = coverKey(listingId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = payload as any;
    await sql`
      INSERT INTO sf_kv (key, value, updated_at)
      VALUES (${key}, ${value}, now())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now()
    `;
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    path.join(DATA_DIR, `${listingId}.json`),
    JSON.stringify(payload),
    "utf8"
  );
}

export async function loadListingCover(
  listingId: number
): Promise<{ mime: string; body: Buffer } | null> {
  if (hasDatabase()) {
    try {
      const sql = await ensurePgTable();
      const key = coverKey(listingId);
      const rows = await sql`SELECT value FROM sf_kv WHERE key = ${key} LIMIT 1`;
      if (!rows.length) return null;
      const value = rows[0].value as CoverPayload;
      if (!value?.data) return null;
      return {
        mime: value.mime || "image/jpeg",
        body: Buffer.from(value.data, "base64"),
      };
    } catch {
      return null;
    }
  }

  try {
    const raw = await fs.readFile(
      path.join(DATA_DIR, `${listingId}.json`),
      "utf8"
    );
    const value = JSON.parse(raw) as CoverPayload;
    if (!value?.data) return null;
    return {
      mime: value.mime || "image/jpeg",
      body: Buffer.from(value.data, "base64"),
    };
  } catch {
    return null;
  }
}

/** Marker stored on listing.img when bytes live in cover store. */
export const STORED_COVER_MARKER = "stored";

export function isStoredCoverMarker(img: string | undefined | null) {
  const v = (img || "").trim();
  return v === STORED_COVER_MARKER || v === "stored:v1";
}

export async function saveListingGallery(
  listingId: number,
  slot: number,
  dataUrl: string
): Promise<void> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_GALLERY_SLOTS) {
    throw new Error("Invalid gallery slot.");
  }
  const checked = validateListingCoverDataUrl(dataUrl);
  if (!checked.ok) throw new Error(checked.error.replace(/^Cover/i, "Gallery photo"));
  const parsed = parseListingDataUrl(checked.dataUrl)!;
  const payload: CoverPayload = {
    mime: parsed.mime,
    data: parsed.body.toString("base64"),
  };

  if (hasDatabase()) {
    const sql = await ensurePgTable();
    const key = galleryKey(listingId, slot);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = payload as any;
    await sql`
      INSERT INTO sf_kv (key, value, updated_at)
      VALUES (${key}, ${value}, now())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now()
    `;
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    path.join(DATA_DIR, `${listingId}-g${slot}.json`),
    JSON.stringify(payload),
    "utf8"
  );
}

export async function loadListingGallery(
  listingId: number,
  slot: number
): Promise<{ mime: string; body: Buffer } | null> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_GALLERY_SLOTS) {
    return null;
  }
  if (hasDatabase()) {
    try {
      const sql = await ensurePgTable();
      const key = galleryKey(listingId, slot);
      const rows = await sql`SELECT value FROM sf_kv WHERE key = ${key} LIMIT 1`;
      if (!rows.length) return null;
      const value = rows[0].value as CoverPayload;
      if (!value?.data) return null;
      return {
        mime: value.mime || "image/jpeg",
        body: Buffer.from(value.data, "base64"),
      };
    } catch {
      return null;
    }
  }

  try {
    const raw = await fs.readFile(
      path.join(DATA_DIR, `${listingId}-g${slot}.json`),
      "utf8"
    );
    const value = JSON.parse(raw) as CoverPayload;
    if (!value?.data) return null;
    return {
      mime: value.mime || "image/jpeg",
      body: Buffer.from(value.data, "base64"),
    };
  } catch {
    return null;
  }
}

export async function deleteListingGallery(
  listingId: number,
  slot: number
): Promise<void> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_GALLERY_SLOTS) return;
  if (hasDatabase()) {
    try {
      const sql = await ensurePgTable();
      const key = galleryKey(listingId, slot);
      await sql`DELETE FROM sf_kv WHERE key = ${key}`;
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    await fs.unlink(path.join(DATA_DIR, `${listingId}-g${slot}.json`));
  } catch {
    /* ignore */
  }
}

/**
 * Persist up to MAX_GALLERY_SLOTS gallery photos from client data URLs / existing paths.
 * Returns public gallery paths to store on listing.images.
 */
export async function persistListingGalleryImages(
  listingId: number,
  rawImages: unknown,
  version?: string
): Promise<string[]> {
  const incoming = Array.isArray(rawImages) ? rawImages.map((x) => String(x || "").trim()) : [];
  const kept: string[] = [];
  let nextSlot = 0;

  for (const item of incoming) {
    if (!item || nextSlot >= MAX_GALLERY_SLOTS) continue;
    if (item.startsWith("data:image/")) {
      await saveListingGallery(listingId, nextSlot, item);
      kept.push(listingGalleryPath(listingId, nextSlot, version));
      nextSlot += 1;
      continue;
    }
    // Keep existing gallery/API/https URLs; remap our gallery paths to the slot index.
    const galleryMatch = item.match(/\/api\/listings\/\d+\/gallery\/(\d+)/);
    if (galleryMatch) {
      const fromSlot = Number(galleryMatch[1]);
      if (fromSlot !== nextSlot) {
        const blob = await loadListingGallery(listingId, fromSlot);
        if (blob) {
          const dataUrl = `data:${blob.mime};base64,${blob.body.toString("base64")}`;
          await saveListingGallery(listingId, nextSlot, dataUrl);
        }
      }
      kept.push(listingGalleryPath(listingId, nextSlot, version));
      nextSlot += 1;
      continue;
    }
    if (/^https?:\/\//i.test(item) || item.startsWith("/")) {
      kept.push(item);
      nextSlot += 1;
    }
  }

  // Clear unused higher slots so removed photos disappear.
  for (let slot = nextSlot; slot < MAX_GALLERY_SLOTS; slot++) {
    await deleteListingGallery(listingId, slot);
  }

  return kept;
}
