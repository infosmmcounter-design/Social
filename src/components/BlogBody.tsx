import { renderBlogBodyHtml } from "@/lib/blog-body";
import { resolveBlogFormat } from "@/lib/php-blog";

/** Renders plain blog bodies; PHP pages use BlogPhpFrame instead. */
export function BlogBody({
  body,
  phpLabel = "PHP",
  format,
}: {
  body: string;
  phpLabel?: string;
  format?: "plain" | "php" | string;
}) {
  if (resolveBlogFormat(format, body) === "php") {
    return null;
  }
  const html = renderBlogBodyHtml(body, phpLabel);
  if (!html) return null;
  return (
    <div
      className="blog-body"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
