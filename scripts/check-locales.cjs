"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const i18nSrc = fs.readFileSync(path.join(ROOT, "public/js/core/i18n.js"), "utf8");

const ctx = {
  Object,
  Array,
  String,
  Number,
  Boolean,
  Map,
  Set,
  Promise,
  RegExp,
  Date,
  Math,
  JSON,
  console,
  globalThis: {}
};
vm.runInNewContext(
  i18nSrc + "\nglobalThis.__I18N_EN = I18N_EN;\nglobalThis.__SUPPORTED_LANGS = SUPPORTED_LANGS;",
  ctx
);

const I18N_EN = ctx.globalThis.__I18N_EN;
const SUPPORTED_LANGS = ctx.globalThis.__SUPPORTED_LANGS;

if (!I18N_EN || !Array.isArray(SUPPORTED_LANGS)) {
  throw new Error("Failed to load I18N_EN or SUPPORTED_LANGS from public/js/core/i18n.js");
}

function flattenKeys(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

const enFlat = flattenKeys(I18N_EN);
const enKeys = Object.keys(enFlat);
const locales = SUPPORTED_LANGS.map((l) => l.code).filter((c) => c !== "en");
const errors = [];

for (const code of locales) {
  const filePath = path.join(ROOT, "public/locales", `${code}.json`);
  if (!fs.existsSync(filePath)) {
    errors.push(`[${code}] Missing file: ${filePath}`);
    continue;
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    errors.push(`[${code}] Invalid JSON: ${err.message}`);
    continue;
  }
  const flat = flattenKeys(data);
  const missing = enKeys.filter((k) => !(k in flat));
  const empty = enKeys.filter((k) => k in flat && (typeof flat[k] !== "string" || !flat[k].trim()));
  const extra = Object.keys(flat).filter((k) => !(k in enFlat));

  if (missing.length) {
    errors.push(`[${code}] Missing ${missing.length} key(s): ${missing.slice(0, 10).join(", ")}`);
  }
  if (empty.length) {
    errors.push(`[${code}] Empty/non-string ${empty.length} key(s): ${empty.slice(0, 10).join(", ")}`);
  }
  if (extra.length) {
    errors.push(`[${code}] Extra ${extra.length} key(s): ${extra.slice(0, 10).join(", ")}`);
  }
}

if (errors.length) {
  console.error("Locale parity check FAILED:\n" + errors.join("\n"));
  process.exit(1);
}

console.log(
  `Validated ${locales.length} locale JSON files OK (${enKeys.length} keys each, 100% parity with I18N_EN)`
);
