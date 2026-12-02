import { NextResponse } from "next/server";
import { readStore } from "@/lib/db";
import { renderPhpBlog, resolveBlogFormat } from "@/lib/php-blog";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Public HTML render of a PHP-format blog post (safe interpreter).
 * Used by the blog detail iframe so full landing pages keep their own CSS.
 */
export async function GET(_req: Request, ctx: Ctx) {
  const { id: raw } = await ctx.params;
  const id = Number(raw);
  if (!Number.isFinite(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const store = await readStore();
  const post = store.posts.find((p) => p.id === id);
  if (!post) return new NextResponse("Not found", { status: 404 });

  const format = resolveBlogFormat(post.format, post.body);
  if (format !== "php") {
    return new NextResponse("Not a PHP blog post", { status: 400 });
  }

  const rendered = renderPhpBlog(post.body);
  let html = rendered.html;
  if (!rendered.isDocument) {
    html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${
      post.title.replace(/</g, "&lt;") || "Blog"
    }</title></head><body>${html}</body></html>`;
  }

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
