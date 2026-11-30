import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_COVER_DATA_URL,
  validateListingCoverDataUrl,
} from "./listing-cover-store";

describe("listing cover validation", () => {
  it("rejects empty and non-image payloads", () => {
    assert.equal(validateListingCoverDataUrl("").ok, false);
    assert.equal(validateListingCoverDataUrl("https://x.test/a.jpg").ok, false);
    assert.equal(validateListingCoverDataUrl("data:text/plain,hi").ok, false);
  });

  it("accepts a small jpeg data URL", () => {
    // 1x1 jpeg
    const tiny =
      "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAGfAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAQUCf//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQMBAT8Bf//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQIBAT8Bf//Z";
    const res = validateListingCoverDataUrl(tiny);
    assert.equal(res.ok, true);
  });

  it("rejects oversized data URLs", () => {
    const huge = `data:image/jpeg;base64,${"A".repeat(MAX_COVER_DATA_URL)}`;
    const res = validateListingCoverDataUrl(huge);
    assert.equal(res.ok, false);
  });
});
