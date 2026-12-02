import { NextResponse } from "next/server";
import { readStore, updateStore, nextId } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isLocale, type LocaleCode } from "@/lib/i18n/locales";
import { localizePost } from "@/lib/i18n/blog";
import {
  persistBlogGalleryImages,
  persistBlogThumbnail,
} from "@/lib/blog-image-store";
import { resolveBlogFormat } from "@/lib/php-blog";

function parsePublishDate(raw: unknown, fallbackIso: string): string {
  const s = String(raw || "").trim();
  if (!s) return fallbackIso;
  // Accept YYYY-MM-DD from <input type="date"> or full ISO.
  const iso =
    /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00.000Z` : s;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return fallbackIso;
  return new Date(t).toISOString();
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const langRaw = searchParams.get("lang") || "en";
  const locale: LocaleCode = isLocale(langRaw) ? langRaw : "en";
  const store = await readStore();
  if (id) {
    const post = store.posts.find((p) => p.id === Number(id));
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ post: localizePost(post, locale), locale });
  }
  return NextResponse.json({
    posts: store.posts.map((p) => localizePost(p, locale)),
    locale,
  });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin"]);
  if (auth.error)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json();
  const title = String(body.title || "").trim();
  const postBody = String(body.body || "").trim();
  if (!title || !postBody)
    return NextResponse.json(
      { error: "Title and body required" },
      { status: 400 }
    );

  const now = new Date().toISOString();
  const publishedAt = parsePublishDate(body.publishedAt, now);
  const format = resolveBlogFormat(body.format, postBody);
  const stamp = String(Date.now());

  let id = 0;
  await updateStore((data) => {
    id = nextId(data);
    data.posts.unshift({
      id,
      title,
      body: postBody,
      format,
      createdAt: now,
      publishedAt,
      thumbnail: "",
      images: [],
    });
  });

  try {
    const thumbnail = await persistBlogThumbnail(id, body.thumbnail, stamp);
    const images = await persistBlogGalleryImages(id, body.images, stamp);
    await updateStore((data) => {
      const row = data.posts.find((p) => p.id === id);
      if (!row) return;
      row.thumbnail = thumbnail;
      row.images = images;
    });
  } catch (err) {
    await updateStore((data) => {
      data.posts = data.posts.filter((p) => p.id !== id);
    });
    const message =
      err instanceof Error ? err.message : "Could not save blog images";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ id, publishedAt });
}

export async function DELETE(req: Request) {
  const auth = await requireUser(["admin"]);
  if (auth.error)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json();
  await updateStore((data) => {
    data.posts = data.posts.filter((p) => p.id !== Number(body.id));
  });
  return NextResponse.json({ ok: true });
}
