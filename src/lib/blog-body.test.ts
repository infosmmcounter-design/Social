import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseBlogBody,
  renderBlogBodyHtml,
  escapeHtml,
} from "./blog-body";

describe("blog-body PHP support", () => {
  it("keeps plain text as a single part", () => {
    const parts = parseBlogBody("Hello blog");
    assert.deepEqual(parts, [{ type: "text", text: "Hello blog" }]);
  });

  it("extracts fenced php blocks", () => {
    const parts = parseBlogBody(
      "Intro\n```php\n<?php echo 1; ?>\n```\nOutro"
    );
    assert.equal(parts.length, 3);
    assert.equal(parts[0].type, "text");
    assert.equal(parts[1].type, "php");
    if (parts[1].type === "php") {
      assert.match(parts[1].code, /echo 1/);
    }
    assert.equal(parts[2].type, "text");
  });

  it("extracts raw php tags", () => {
    const parts = parseBlogBody("Before <?php echo 'x'; ?> after");
    assert.equal(parts.length, 3);
    assert.equal(parts[1].type, "php");
  });

  it("renders php safely without executing tags", () => {
    const html = renderBlogBodyHtml("Hi <?php system('id'); ?>");
    assert.match(html, /blog-php/);
    assert.match(html, /&lt;\?php/);
    assert.doesNotMatch(html, /<\?php/);
    assert.match(html, /system\(&#39;id&#39;\)/);
  });

  it("escapes html in text regions", () => {
    assert.equal(escapeHtml("<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");
    const html = renderBlogBodyHtml("<script>alert(1)</script>");
    assert.match(html, /&lt;script&gt;/);
  });
});
