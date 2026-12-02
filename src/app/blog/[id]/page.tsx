import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readStore } from "@/lib/db";
import { localizePost, postPublishedAt } from "@/lib/i18n/blog";
import { parseLocaleParam } from "@/lib/i18n/content";
import { t } from "@/lib/i18n/messages";
import { withLocalePrefix } from "@/lib/i18n/locale-path";
import { hreflangAlternates, localizedUrl } from "@/lib/i18n/seo";
import type { LocaleCode } from "@/lib/i18n/locales";
import { BlogBody } from "@/components/BlogBody";

async function currentLocale(lang?: string): Promise<LocaleCode> {
  if (lang) return parseLocaleParam(lang);
  const jar = await cookies();
  return parseLocaleParam(jar.get("sf_locale")?.value);
}

function formatPostDate(iso: string, locale: LocaleCode): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  try {
    return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const locale = await currentLocale((await searchParams).lang);
  const store = await readStore();
  const post = store.posts.find((p) => p.id === Number(id));
  if (!post) return { title: t(locale, "blog.title") };
  const tr = localizePost(post, locale);
  const description = tr.body
    .replace(/```php[\s\S]*?```/gi, " ")
    .replace(/<\?php[\s\S]*?(?:\?>|$)/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return {
    title: `${tr.title} | SocialsFlip`,
    description,
    alternates: {
      canonical: localizedUrl(`/blog/${post.id}`, locale),
      languages: hreflangAlternates(`/blog/${post.id}`).languages,
    },
    openGraph: {
      title: tr.title,
      description,
      ...(post.thumbnail ? { images: [{ url: post.thumbnail }] } : {}),
    },
  };
}

export default async function BlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  const locale = await currentLocale((await searchParams).lang);
  const store = await readStore();
  const post = store.posts.find((p) => p.id === Number(id));
  if (!post) notFound();
  const tr = localizePost(post, locale);
  const when = formatPostDate(postPublishedAt(post), locale);
  const gallery = [post.thumbnail, ...(post.images || [])]
    .map((u) => (u || "").trim())
    .filter(Boolean);

  return (
    <article className="sec" style={{ maxWidth: 720 }}>
      <Link className="mut sm" href={withLocalePrefix("/blog", locale)}>
        {t(locale, "listing.back")} · {t(locale, "blog.title")}
      </Link>
      <h1 style={{ fontSize: "2rem", marginTop: 8 }}>{tr.title}</h1>
      <p className="mut sm" style={{ marginTop: 4 }}>
        {t(locale, "blog.publishedOn").replace("{date}", when)}
      </p>
      {gallery.length ? (
        <div className="blog-gallery" style={{ marginTop: 16 }}>
          {gallery.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${src}-${i}`}
              src={src}
              alt=""
              className={i === 0 ? "blog-hero-img" : "blog-extra-img"}
            />
          ))}
        </div>
      ) : null}
      <div style={{ marginTop: 18 }}>
        <BlogBody body={tr.body} phpLabel={t(locale, "blog.phpCode")} />
      </div>
    </article>
  );
}
