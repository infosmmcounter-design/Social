import { promises as fs } from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";
import {
  parseListingDataUrl,
  validateListingCoverDataUrl,
} from "@/lib/listing-cover-store";
import {
  MAX_BLOG_EXTRA_IMAGES,
  MAX_BLOG_IMAGE_SLOTS,
} from "@/lib/blog-constants";

export { MAX_BLOG_EXTRA_IMAGES, MAX_BLOG_IMAGE_SLOTS };

const DATA_DIR = path.join(process.cwd(), "data", "blog-images");

type ImagePayload = { mime: string; data: string };

function hasDatabase() {
  return !!process.env.DATABASE_URL;
}

function imageKey(postId: number, slot: number) {
  return `sf_blog_image_${postId}_${slot}`;
}

export function blogImagePath(postId: number, slot: number, version?: string) {
  const v = version ? `?v=${encodeURIComponent(version)}` : "";
  return `/api/blog/${postId}/image/${slot}${v}`;
}

export const STORED_BLOG_THUMB_MARKER = "stored";

export function isStoredBlogThumb(img: string | undefined | null) {
  const v = (img || "").trim();
  return v === STORED_BLOG_THUMB_MARKER || v === "stored:v1";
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

function assertSlot(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_BLOG_IMAGE_SLOTS) {
    throw new Error("Invalid blog image slot.");
  }
}

export async function saveBlogImage(
  postId: number,
  slot: number,
  dataUrl: string
): Promise<void> {
  assertSlot(slot);
  const checked = validateListingCoverDataUrl(dataUrl);
  if (!checked.ok) {
    throw new Error(checked.error.replace(/^Cover/i, "Blog image"));
  }
  const parsed = parseListingDataUrl(checked.dataUrl)!;
  const payload: ImagePayload = {
    mime: parsed.mime,
    data: parsed.body.toString("base64"),
  };

  if (hasDatabase()) {
    const sql = await ensurePgTable();
    const key = imageKey(postId, slot);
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
    path.join(DATA_DIR, `${postId}-${slot}.json`),
    JSON.stringify(payload),
    "utf8"
  );
}

export async function loadBlogImage(
  postId: number,
  slot: number
): Promise<{ mime: string; body: Buffer } | null> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_BLOG_IMAGE_SLOTS) {
    return null;
  }
  if (hasDatabase()) {
    try {
      const sql = await ensurePgTable();
      const key = imageKey(postId, slot);
      const rows = await sql`SELECT value FROM sf_kv WHERE key = ${key} LIMIT 1`;
      if (!rows.length) return null;
      const value = rows[0].value as ImagePayload;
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
      path.join(DATA_DIR, `${postId}-${slot}.json`),
      "utf8"
    );
    const value = JSON.parse(raw) as ImagePayload;
    if (!value?.data) return null;
    return {
      mime: value.mime || "image/jpeg",
      body: Buffer.from(value.data, "base64"),
    };
  } catch {
    return null;
  }
}

export async function deleteBlogImage(
  postId: number,
  slot: number
): Promise<void> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_BLOG_IMAGE_SLOTS) return;
  if (hasDatabase()) {
    try {
      const sql = await ensurePgTable();
      const key = imageKey(postId, slot);
      await sql`DELETE FROM sf_kv WHERE key = ${key}`;
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    await fs.unlink(path.join(DATA_DIR, `${postId}-${slot}.json`));
  } catch {
    /* ignore */
  }
}

/**
 * Persist thumbnail (slot 0) from a data URL / existing path.
 * Returns the public path or https URL to store on BlogPost.thumbnail.
 */
export async function persistBlogThumbnail(
  postId: number,
  raw: unknown,
  version?: string
): Promise<string> {
  const item = String(raw || "").trim();
  if (!item) {
    await deleteBlogImage(postId, 0);
    return "";
  }
  if (item.startsWith("data:image/")) {
    await saveBlogImage(postId, 0, item);
    return blogImagePath(postId, 0, version);
  }
  if (isStoredBlogThumb(item) || item.includes(`/api/blog/${postId}/image/0`)) {
    return blogImagePath(postId, 0, version);
  }
  if (/^https?:\/\//i.test(item) || item.startsWith("/")) {
    return item;
  }
  return "";
}

/**
 * Persist up to MAX_BLOG_EXTRA_IMAGES gallery photos (slots 1..).
 * Returns public paths for BlogPost.images.
 */
export async function persistBlogGalleryImages(
  postId: number,
  rawImages: unknown,
  version?: string
): Promise<string[]> {
  const incoming = Array.isArray(rawImages)
    ? rawImages.map((x) => String(x || "").trim())
    : [];
  const kept: string[] = [];
  let nextSlot = 1;

  for (const item of incoming) {
    if (!item || nextSlot >= MAX_BLOG_IMAGE_SLOTS) continue;
    if (item.startsWith("data:image/")) {
      await saveBlogImage(postId, nextSlot, item);
      kept.push(blogImagePath(postId, nextSlot, version));
      nextSlot += 1;
      continue;
    }
    const match = item.match(/\/api\/blog\/\d+\/image\/(\d+)/);
    if (match) {
      const fromSlot = Number(match[1]);
      if (fromSlot !== nextSlot && fromSlot >= 1) {
        const blob = await loadBlogImage(postId, fromSlot);
        if (blob) {
          const dataUrl = `data:${blob.mime};base64,${blob.body.toString("base64")}`;
          await saveBlogImage(postId, nextSlot, dataUrl);
        }
      }
      kept.push(blogImagePath(postId, nextSlot, version));
      nextSlot += 1;
      continue;
    }
    if (/^https?:\/\//i.test(item) || item.startsWith("/")) {
      kept.push(item);
      nextSlot += 1;
    }
  }

  for (let slot = nextSlot; slot < MAX_BLOG_IMAGE_SLOTS; slot++) {
    await deleteBlogImage(postId, slot);
  }

  return kept;
}
