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
        "Cover photo is too large after compress. Use a clearer photo under 2MB.",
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
