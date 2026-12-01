#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dictsDir = path.join(__dirname, "../src/lib/i18n/dicts");

const BRAND_ONLY = new Set([
  "YouTube",
  "TikTok",
  "Instagram",
  "Facebook",
  "Google",
  "USDT",
  "TRC20",
  "BEP20",
  "SocialsFlip",
  "X (Twitter)",
  "FAQ",
]);

const en = JSON.parse(fs.readFileSync(path.join(dictsDir, "en.json"), "utf8"));
const enKeys = Object.keys(en);

const locales = ["ar", "ko", "zh", "ja", "ru", "fil", "de", "fr", "es"];
const summary = { en: enKeys.length };

for (const loc of locales) {
  const d = JSON.parse(fs.readFileSync(path.join(dictsDir, `${loc}.json`), "utf8"));
  const dk = Object.keys(d);
  summary[loc] = dk.length;
  const missing = enKeys.filter((k) => !(k in d));
  const extra = dk.filter((k) => !(k in en));
  if (missing.length || extra.length) {
    console.log(loc, "MISSING", missing.length, "EXTRA", extra.length);
  }
  let same = 0;
  let total = 0;
  for (const k of enKeys) {
    if (BRAND_ONLY.has(en[k]) || en[k] === d[k]) {
      if (en[k] === d[k] && !BRAND_ONLY.has(en[k])) same++;
    }
    total++;
  }
  const diffRate = ((total - same) / total) * 100;
  console.log(
    loc,
    "keys",
    dk.length,
    "same-as-en (non-brand)",
    same,
    `diff ${diffRate.toFixed(1)}%`
  );
}

console.log("\nJSON summary:", JSON.stringify(summary, null, 2));