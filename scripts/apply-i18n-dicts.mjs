#!/usr/bin/env node
/**
 * Merge existing + /tmp/translated_*.json into src/lib/i18n/dicts/*.json
 * then rebuild messages.ts as full Dict per locale (no Partial EN leftovers).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dictDir = path.join(root, "src/lib/i18n/dicts");
const messagesPath = path.join(root, "src/lib/i18n/messages.ts");
const locales = ["ko", "ar", "zh", "ja", "ru", "fil", "de", "fr", "es"];

let en = JSON.parse(fs.readFileSync(path.join(dictDir, "en.json"), "utf8"));
const enFullPath = "/tmp/i18n_all_en.json";
if (fs.existsSync(enFullPath)) {
  en = { ...JSON.parse(fs.readFileSync(enFullPath, "utf8")), ...en };
}
const enExtraPath = "/tmp/en_extra_keys.json";
if (fs.existsSync(enExtraPath)) {
  en = { ...JSON.parse(fs.readFileSync(enExtraPath, "utf8")), ...en };
}
const existing = JSON.parse(fs.readFileSync("/tmp/existing_locales.json", "utf8"));

function esc(s) {
  return JSON.stringify(s);
}

function dumpDict(obj) {
  const keys = Object.keys(obj).sort((a, b) => {
    // keep en.json insertion order prefer
    return 0;
  });
  // preserve en key order
  const ordered = Object.keys(en);
  for (const k of Object.keys(obj)) if (!ordered.includes(k)) ordered.push(k);
  return ordered.map((k) => `  ${esc(k)}: ${esc(obj[k])},`).join("\n");
}

const packs = { en: { ...en } };
for (const loc of locales) {
  const pack = { ...en, ...(existing[loc] || {}) };
  const trPath = `/tmp/translated_${loc}.json`;
  if (fs.existsSync(trPath)) {
    Object.assign(pack, JSON.parse(fs.readFileSync(trPath, "utf8")));
  } else {
    console.warn("MISSING translation file", trPath);
  }
  // ensure every en key present
  for (const k of Object.keys(en)) {
    if (!pack[k]) pack[k] = en[k];
  }
  packs[loc] = pack;
  fs.writeFileSync(path.join(dictDir, `${loc}.json`), JSON.stringify(pack, null, 2) + "\n");
}

// Union every key seen in any pack (translations may add keys before en.json catches up).
const keySet = new Set(Object.keys(en));
for (const loc of ["en", ...locales]) {
  for (const k of Object.keys(packs[loc])) keySet.add(k);
}
const allKeys = [...Object.keys(en)];
for (const k of keySet) {
  if (!allKeys.includes(k)) allKeys.push(k);
}
packs.en = { ...packs.en };
for (const k of allKeys) {
  if (!packs.en[k]) packs.en[k] = en[k] || k;
}
for (const loc of locales) {
  for (const k of allKeys) {
    if (!packs[loc][k]) packs[loc][k] = packs.en[k];
  }
}
fs.writeFileSync(path.join(dictDir, "en.json"), JSON.stringify(packs.en, null, 2) + "\n");
const union = allKeys.map((k) => `  | ${esc(k)}`).join("\n");

let out = `import type { LocaleCode } from "./locales";

/** Core UI dictionary — every locale must cover these keys. */
export type MsgKey =
${union};

type Dict = Record<MsgKey, string>;

`;

const enOrdered = { ...packs.en };
out += `const en: Dict = {\n${dumpDict(enOrdered).replace(/,$/, "")}\n};\n\n`;
for (const loc of locales) {
  out += `const ${loc}: Dict = {\n${dumpDict(packs[loc]).replace(/,$/, "")}\n};\n\n`;
}

out += `const TABLE: Record<LocaleCode, Dict> = {
  en,
  ko,
  ar,
  zh,
  ja,
  ru,
  fil,
  de,
  fr,
  es,
};

export function t(locale: LocaleCode, key: MsgKey): string {
  return TABLE[locale]?.[key] || en[key] || key;
}

export function dictFor(locale: LocaleCode): Dict {
  return { ...(TABLE[locale] || en) };
}
`;

fs.writeFileSync(messagesPath, out);
console.log("Wrote messages.ts keys", allKeys.length);
for (const loc of ["en", ...locales]) {
  const miss = allKeys.filter((k) => !packs[loc][k]);
  const same = allKeys.filter((k) => packs[loc][k] === en[k] && !/SocialsFlip|USDT|TRC20|BEP20|YouTube|TikTok|Instagram|Facebook|Google|^X /.test(en[k]) && en[k].length > 12).length;
  console.log(loc, "keys", Object.keys(packs[loc]).length, "missing", miss.length, "stillEnish", same);
}
