import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeSeoTags } from "./seo-tags";

describe("normalizeSeoTags", () => {
  it("keeps up to 3 unique trimmed tags", () => {
    assert.deepEqual(
      normalizeSeoTags([
        "  youtube thumbnails ",
        "Reels editing",
        "youtube thumbnails",
        "extra",
        "overflow",
      ]),
      ["youtube thumbnails", "Reels editing", "extra"]
    );
  });

  it("parses comma-separated strings and drops empties", () => {
    assert.deepEqual(normalizeSeoTags("a, , b|c\nd"), ["a", "b", "c"]);
  });
});
