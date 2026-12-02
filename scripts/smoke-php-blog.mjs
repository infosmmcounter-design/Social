/**
 * Smoke: create PHP blog post → save → public render HTML.
 * Usage: node scripts/smoke-php-blog.mjs [baseUrl]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] || "http://127.0.0.1:3000";
const sample = fs.readFileSync(
  path.join(root, "src/lib/fixtures/sample-php-blog.php"),
  "utf8"
);

function cookieFrom(res) {
  const raw = res.headers.getSetCookie?.() || [];
  if (raw.length) {
    return raw.map((c) => c.split(";")[0]).join("; ");
  }
  const single = res.headers.get("set-cookie");
  return single ? single.split(";")[0] : "";
}

async function main() {
  const login = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "admin@socialsflip.com",
      password: "admin123",
    }),
  });
  const loginBody = await login.json().catch(() => ({}));
  if (!login.ok) {
    throw new Error(`login failed ${login.status} ${JSON.stringify(loginBody)}`);
  }
  const cookie = cookieFrom(login);
  if (!cookie) throw new Error("no session cookie from login");

  const title = `PHP smoke ${Date.now()}`;
  const create = await fetch(`${base}/api/blog`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie,
    },
    body: JSON.stringify({
      title,
      body: sample,
      format: "php",
      publishedAt: new Date().toISOString().slice(0, 10),
    }),
  });
  const created = await create.json().catch(() => ({}));
  if (!create.ok) {
    throw new Error(`create failed ${create.status} ${JSON.stringify(created)}`);
  }
  const id = created.id;
  if (!id) throw new Error("create missing id");

  const render = await fetch(`${base}/api/blog/${id}/render`);
  const html = await render.text();
  if (!render.ok) throw new Error(`render failed ${render.status}`);
  if (!/<!doctype html>/i.test(html)) throw new Error("render missing doctype");
  if (/<\?php|<\?=|```php/i.test(html)) {
    throw new Error("render still contains raw PHP tags");
  }
  if (!/Browse YouTube Channel Listings/i.test(html)) {
    throw new Error("render missing expected page CTA");
  }
  if (!/content="Learn how to evaluate a YouTube channel/i.test(html)) {
    throw new Error("render missing expanded meta description");
  }

  const page = await fetch(`${base}/blog/${id}`);
  const pageHtml = await page.text();
  if (!page.ok) throw new Error(`blog page failed ${page.status}`);
  if (!pageHtml.includes(`/api/blog/${id}/render`)) {
    throw new Error("blog page missing PHP iframe src");
  }
  if (!/PHP page|phpPageBadge|blog-php-frame/i.test(pageHtml)) {
    throw new Error("blog page missing PHP frame markers");
  }

  // cleanup
  await fetch(`${base}/api/blog`, {
    method: "DELETE",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ id }),
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        id,
        title,
        renderBytes: html.length,
        checks: [
          "login",
          "create php format",
          "render expands htmlspecialchars",
          "no raw php left",
          "public /blog/[id] iframe",
        ],
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
