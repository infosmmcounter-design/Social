/**
 * Safe PHP-page interpreter for admin blog posts.
 *
 * Supports the common “save as .php landing page” pattern used on this site:
 * - `<?php $name = '…'; ?>` string/number assignments
 * - `<?= htmlspecialchars($name, …) ?>`, `<?= $name ?>`, `<?php echo …; ?>`
 *
 * Does NOT execute arbitrary PHP (no includes, system, eval, loops, etc.).
 */

export type BlogFormat = "plain" | "php";

export type PhpBlogRenderResult = {
  html: string;
  isDocument: boolean;
  title: string | null;
  description: string | null;
};

const FENCE_WRAP_RE = /^```(?:php)?\s*\n?([\s\S]*?)```\s*/i;
const PHP_OPEN_RE = /<\?(?:php|=)?/i;

/** True when body looks like a PHP page (not a plain text/HTML post). */
export function looksLikePhpPage(body: string): boolean {
  const src = String(body || "").trim();
  if (!src) return false;
  if (/^```php\b/i.test(src)) return true;
  if (!PHP_OPEN_RE.test(src)) return false;
  // Full pages or templated HTML with short echoes.
  if (/<!doctype\s+html/i.test(src) || /<html[\s>]/i.test(src)) return true;
  if (/<\?=\s*/.test(src) && /<\w[\s\S]*?>/.test(src)) return true;
  // Mostly PHP source with assignments.
  if (/\$\w+\s*=/.test(src) && /<\?(?:php|=)/i.test(src)) return true;
  return false;
}

export function resolveBlogFormat(
  format: unknown,
  body: string
): BlogFormat {
  const raw = String(format || "")
    .trim()
    .toLowerCase();
  if (raw === "php") return "php";
  if (raw === "plain" || raw === "text" || raw === "html") return "plain";
  return looksLikePhpPage(body) ? "php" : "plain";
}

function stripLeadingFences(source: string): string {
  let s = source.replace(/^\uFEFF/, "");
  // Admin toolbar sometimes prepended an empty ```php fence before real content.
  while (FENCE_WRAP_RE.test(s)) {
    s = s.replace(FENCE_WRAP_RE, (_m, inner: string) => {
      const t = String(inner || "").trim();
      // Empty / stub fence — drop it.
      if (!t || /^<\?php\s*\?>$/i.test(t)) return "";
      return t;
    });
  }
  // Also drop a lone empty fence that isn't the whole file.
  s = s.replace(/```php\s*\n?<\?php\s*\?>\s*```\s*/gi, "");
  return s.trim();
}

function phpHtmlspecialchars(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parsePhpScalar(raw: string): string | number | null {
  const s = raw.trim();
  if (!s) return null;
  const dq = s.match(/^"((?:\\.|[^"\\])*)"$/);
  if (dq) {
    return dq[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");
  }
  const sq = s.match(/^'((?:\\'|\\\\|[^'])*)'$/);
  if (sq) {
    return sq[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  }
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if (s === "true") return "1";
  if (s === "false" || s === "null") return "";
  return null;
}

function collectAssignments(phpCode: string, vars: Map<string, string>): void {
  // Strip block + line comments so they don't create false matches.
  const cleaned = phpCode
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/(^|[^\\])#.*$/gm, "$1");

  const assignRe =
    /\$([A-Za-z_][A-Za-z0-9_]*)\s*=\s*("(?:\\.|[^"\\])*"|'(?:\\'|\\\\|[^'])*'|-?\d+(?:\.\d+)?|true|false|null)\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = assignRe.exec(cleaned))) {
    const parsed = parsePhpScalar(m[2]);
    if (parsed === null) continue;
    vars.set(m[1], String(parsed));
  }
}

const FORBIDDEN_PHP_RE =
  /\b(eval|assert|system|exec|shell_exec|passthru|proc_open|popen|`|include(?:_once)?|require(?:_once)?|file_get_contents|file_put_contents|fopen|fwrite|curl_exec|move_uploaded_file|unserialize|create_function|preg_replace\s*\(.+\/e|assert)\b/i;

function evalEchoExpression(
  exprRaw: string,
  vars: Map<string, string>
): string | null {
  let expr = exprRaw.trim().replace(/;+\s*$/, "");
  if (!expr) return "";
  if (FORBIDDEN_PHP_RE.test(expr)) return null;

  // htmlspecialchars($var, …) or htmlentities($var, …)
  const hs = expr.match(
    /^(?:\\\\)?htmlspecialchars\s*\(\s*\$([A-Za-z_][A-Za-z0-9_]*)\s*(?:,[\s\S]*)?\)$/i
  );
  if (hs) {
    return phpHtmlspecialchars(vars.get(hs[1]) ?? "");
  }
  const he = expr.match(
    /^(?:\\\\)?htmlentities\s*\(\s*\$([A-Za-z_][A-Za-z0-9_]*)\s*(?:,[\s\S]*)?\)$/i
  );
  if (he) {
    return phpHtmlspecialchars(vars.get(he[1]) ?? "");
  }

  // Bare $var
  const bare = expr.match(/^\$([A-Za-z_][A-Za-z0-9_]*)$/);
  if (bare) return vars.get(bare[1]) ?? "";

  // String / number literal
  const lit = parsePhpScalar(expr);
  if (lit !== null) return String(lit);

  // Concatenation: $a . 'x' . $b  (simple)
  if (expr.includes(".")) {
    const parts = expr.split(/\s*\.\s*/);
    if (parts.length > 1) {
      let out = "";
      for (const part of parts) {
        const piece = evalEchoExpression(part, vars);
        if (piece === null) return null;
        out += piece;
      }
      return out;
    }
  }

  return null;
}

function processPhpBlock(
  tag: string,
  inner: string,
  vars: Map<string, string>
): string {
  const isEcho = tag.startsWith("<?=");
  const code = inner.trim();

  if (!isEcho) {
    if (FORBIDDEN_PHP_RE.test(code)) {
      // Drop dangerous blocks entirely rather than echoing them.
      return "";
    }
    collectAssignments(code, vars);
    // Non-echo blocks produce no output (assignments / comments only).
    // Allow a single echo/print statement inside a full php block.
    const echoStmt = code.match(
      /(?:^|[;\s])(?:echo|print)\s+([\s\S]+?);?\s*$/i
    );
    if (echoStmt && !/\$\w+\s*=/.test(code.slice(echoStmt.index ?? 0))) {
      // Only treat as echo-only if the block is essentially just echo/print.
      const onlyEcho = /^(?:echo|print)\s+/i.test(code);
      if (onlyEcho) {
        const v = evalEchoExpression(echoStmt[1], vars);
        return v === null ? "" : v;
      }
    }
    return "";
  }

  // <?= ... ?>
  let expr = code;
  if (/^(?:echo|print)\b/i.test(expr)) {
    expr = expr.replace(/^(?:echo|print)\s+/i, "");
  }
  const v = evalEchoExpression(expr, vars);
  return v === null ? "" : v;
}

/**
 * Interpret a PHP blog body into HTML (safe subset).
 */
export function renderPhpBlog(body: string): PhpBlogRenderResult {
  const source = stripLeadingFences(String(body || ""));
  const vars = new Map<string, string>();

  // Walk PHP tags left-to-right so later echoes see earlier assignments.
  const tagRe = /<\?(php|=)?([\s\S]*?)(?:\?>|$)/gi;
  let out = "";
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(source))) {
    out += source.slice(cursor, match.index);
    const full = match[0];
    const kind = match[1] || "";
    const inner = match[2] || "";
    const open = kind === "=" ? "<?=" : "<?php";
    out += processPhpBlock(open, inner, vars);
    cursor = match.index + full.length;
  }
  out += source.slice(cursor);

  const html = out.trim();
  const isDocument =
    /^<!doctype\s+html/i.test(html) || /^<html[\s>]/i.test(html);

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i
  ) || html.match(
    /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["'][^>]*>/i
  );

  return {
    html,
    isDocument,
    title: titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : null,
    description: descMatch ? descMatch[1].trim() : null,
  };
}

/** Plain-text excerpt for cards / meta (strips PHP + tags). */
export function phpBlogExcerpt(body: string, max = 160): string {
  const rendered = renderPhpBlog(body).html;
  return rendered
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
