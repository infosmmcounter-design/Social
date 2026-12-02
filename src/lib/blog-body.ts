/**
 * Blog body helpers — PHP blocks are displayed safely as code (this stack is
 * Next.js; PHP is not executed). Supports fenced ```php blocks and <?php … ?>.
 */

const PHP_FENCE_RE = /```php\s*\n?([\s\S]*?)```/gi;
const PHP_TAG_RE = /<\?(?:php|=)?[\s\S]*?(?:\?>|$)/gi;

export type BlogBodyPart =
  | { type: "text"; text: string }
  | { type: "php"; code: string };

function normalizePhpCode(raw: string): string {
  return raw.replace(/\r\n/g, "\n").replace(/^\n+|\n+$/g, "");
}

/** Split a blog body into plain text and PHP code parts (display-only). */
export function parseBlogBody(body: string): BlogBodyPart[] {
  const source = String(body || "");
  if (!source) return [];

  const placeholders: { marker: string; code: string }[] = [];
  let working = source;

  working = working.replace(PHP_FENCE_RE, (_m, code: string) => {
    const marker = `\u0000PHP${placeholders.length}\u0000`;
    placeholders.push({ marker, code: normalizePhpCode(code) });
    return marker;
  });

  working = working.replace(PHP_TAG_RE, (m) => {
    const marker = `\u0000PHP${placeholders.length}\u0000`;
    placeholders.push({ marker, code: normalizePhpCode(m) });
    return marker;
  });

  if (!placeholders.length) {
    return [{ type: "text", text: working }];
  }

  const parts: BlogBodyPart[] = [];
  let cursor = 0;
  const markerRe = /\u0000PHP(\d+)\u0000/g;
  let match: RegExpExecArray | null;
  while ((match = markerRe.exec(working))) {
    const before = working.slice(cursor, match.index);
    if (before) parts.push({ type: "text", text: before });
    const idx = Number(match[1]);
    const slot = placeholders[idx];
    if (slot) parts.push({ type: "php", code: slot.code });
    cursor = match.index + match[0].length;
  }
  const tail = working.slice(cursor);
  if (tail) parts.push({ type: "text", text: tail });
  return parts;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Safe HTML for public blog pages (PHP → &lt;pre class="blog-php"&gt;). */
export function renderBlogBodyHtml(body: string, phpLabel = "PHP"): string {
  const parts = parseBlogBody(body);
  if (!parts.length) return "";

  return parts
    .map((part) => {
      if (part.type === "php") {
        const code = escapeHtml(part.code);
        return `<pre class="blog-php" data-lang="${escapeHtml(phpLabel)}"><code>${code}</code></pre>`;
      }
      return `<div class="blog-text">${escapeHtml(part.text)}</div>`;
    })
    .join("");
}

/** Snippets the admin toolbar inserts into the body textarea. */
export const BLOG_PHP_SNIPPETS = {
  block: "```php\n<?php\n\n?>\n```\n",
  echo: "```php\n<?php echo htmlspecialchars($message ?? '', ENT_QUOTES, 'UTF-8'); ?>\n```\n",
  include:
    "```php\n<?php include __DIR__ . '/partials/snippet.php'; ?>\n```\n",
  tags: "```php\n<?php\n\n?>\n```\n",
} as const;

export type BlogPhpSnippetKey = keyof typeof BLOG_PHP_SNIPPETS;
