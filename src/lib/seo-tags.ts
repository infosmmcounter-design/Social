/** Normalize seller-provided Google / SEO search tags for a gig. */

export const MAX_SEO_TAGS = 3;
export const MIN_SEO_TAGS_HINT = 2;
const MAX_TAG_LEN = 48;

export function normalizeSeoTags(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/[,|\n]/)
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const tag = String(item || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_TAG_LEN);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= MAX_SEO_TAGS) break;
  }
  return out;
}
