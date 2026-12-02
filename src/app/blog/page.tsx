import Link from "next/link";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { readStore } from "@/lib/db";
import { localizePost, postPublishedAt } from "@/lib/i18n/blog";
import { parseLocaleParam } from "@/lib/i18n/content";
import { t } from "@/lib/i18n/messages";
import { withLocalePrefix } from "@/lib/i18n/locale-path";
import { hreflangAlternates, localizedUrl } from "@/lib/i18n/seo";
import type { LocaleCode } from "@/lib/i18n/locales";
import { phpBlogExcerpt, resolveBlogFormat } from "@/lib/php-blog";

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
      month: "short",
      day: "numeric",
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const locale = await currentLocale((await searchParams).lang);
  const title = `${t(locale, "blog.title")} | SocialsFlip`;
  return {
    title,
    description: title,
    alternates: {
      canonical: localizedUrl("/blog", locale),
      languages: hreflangAlternates("/blog").languages,
    },
  };
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const locale = await currentLocale((await searchParams).lang);
  const store = await readStore();
  const posts = [...store.posts]
    .sort((a, b) =>
      postPublishedAt(a) < postPublishedAt(b) ? 1 : -1
    )
    .map((p) => localizePost(p, locale));

  return (
    <section className="sec">
      <h1 style={{ fontSize: "2rem" }}>{t(locale, "blog.title")}</h1>
      <div className="grid">
        {posts.map((p) => {
          const when = formatPostDate(postPublishedAt(p), locale);
          const thumb = (p.thumbnail || "").trim();
          const format = resolveBlogFormat(p.format, p.body);
          const excerpt =
            format === "php"
              ? phpBlogExcerpt(p.body, 110)
              : p.body
                  .replace(/```php[\s\S]*?```/gi, " ")
                  .replace(/<\?php[\s\S]*?(?:\?>|$)/gi, " ")
                  .replace(/\s+/g, " ")
                  .trim()
                  .slice(0, 110);
          return (
            <Link
              key={p.id}
              className="card"
              href={withLocalePrefix(`/blog/${p.id}`, locale)}
            >
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="blog-card-thumb"
                  src={thumb}
                  alt=""
                />
              ) : null}
              <h3>{p.title}</h3>
              <p className="mut sm">
                {t(locale, "blog.publishedOn").replace("{date}", when)}
                {format === "php" ? ` · ${t(locale, "blog.phpPageBadge")}` : ""}
              </p>
              <p className="mut sm">
                {excerpt}
                {excerpt.length >= 110 ? "..." : ""}
              </p>
            </Link>
          );
        })}
        {!posts.length ? <p className="mut">{t(locale, "blog.empty")}</p> : null}
      </div>
    </section>
  );
}
