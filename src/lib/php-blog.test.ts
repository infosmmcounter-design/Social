import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  looksLikePhpPage,
  resolveBlogFormat,
  renderPhpBlog,
  phpBlogExcerpt,
} from "./php-blog";

const SAMPLE_PHP = readFileSync(
  path.join(__dirname, "fixtures/sample-php-blog.php"),
  "utf8"
);

describe("php-blog interpreter", () => {
  it("detects PHP landing pages", () => {
    assert.equal(
      looksLikePhpPage("<?php $a = 'x'; ?><!doctype html><html></html>"),
      true
    );
    assert.equal(looksLikePhpPage("Hello plain blog"), false);
    assert.equal(resolveBlogFormat("php", "hi"), "php");
    assert.equal(resolveBlogFormat("", "Hello"), "plain");
  });

  it("assigns vars and expands short echoes", () => {
    const src = `<?php
$pageTitle = 'Hello & World';
$url = 'https://example.com/';
?>
<!doctype html>
<html><head>
<title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></title>
<link rel="canonical" href="<?= htmlspecialchars($url, ENT_QUOTES, 'UTF-8') ?>">
</head><body><h1><?= $pageTitle ?></h1></body></html>`;
    const result = renderPhpBlog(src);
    assert.equal(result.isDocument, true);
    assert.match(result.html, /<title>Hello &amp; World<\/title>/);
    assert.match(result.html, /href="https:\/\/example\.com\/"/);
    // Bare <?= $var ?> does not escape (same as PHP).
    assert.match(result.html, /<h1>Hello & World<\/h1>/);
    assert.doesNotMatch(result.html, /<\?/);
  });

  it("strips empty admin fence stubs before real PHP", () => {
    const src =
      "```php\n<?php\n\n?>\n```\n<?php\n$n = 'SocialsFlip';\n?>\n<p><?= htmlspecialchars($n, ENT_QUOTES, 'UTF-8') ?></p>";
    const result = renderPhpBlog(src);
    assert.match(result.html, /<p>SocialsFlip<\/p>/);
    assert.doesNotMatch(result.html, /```/);
  });

  it("does not execute dangerous PHP", () => {
    const result = renderPhpBlog(
      "<?php system('id'); ?><p><?= htmlspecialchars($x, ENT_QUOTES, 'UTF-8') ?></p>"
    );
    assert.doesNotMatch(result.html, /system/);
    assert.match(result.html, /<p><\/p>/);
  });

  it("renders the live SocialsFlip YouTube guide post", () => {
    const body = SAMPLE_PHP;
    assert.equal(looksLikePhpPage(body), true);
    const result = renderPhpBlog(body);
    assert.equal(result.isDocument, true);
    assert.ok(result.title && /YouTube/i.test(result.title));
    assert.match(result.html, /<!doctype html>/i);
    assert.match(result.html, /Browse YouTube Channel Listings/i);
    assert.match(
      result.html,
      /content="Learn how to evaluate a YouTube channel before buying/
    );
    assert.doesNotMatch(result.html, /<\?php/);
    assert.doesNotMatch(result.html, /<\?=/);
    assert.doesNotMatch(result.html, /```php/);
    const excerpt = phpBlogExcerpt(body, 80);
    assert.ok(excerpt.length > 20);
    assert.doesNotMatch(excerpt, /<\?/);
  });
});
