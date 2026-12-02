import { renderBlogBodyHtml } from "@/lib/blog-body";

/** Renders blog body with PHP regions as safe display-only code blocks. */
export function BlogBody({
  body,
  phpLabel = "PHP",
}: {
  body: string;
  phpLabel?: string;
}) {
  const html = renderBlogBodyHtml(body, phpLabel);
  if (!html) return null;
  return (
    <div
      className="blog-body"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
