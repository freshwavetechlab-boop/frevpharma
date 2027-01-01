// Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { CATEGORIES, DOCUMENT_TYPES, INDIAN_STATES, LICENCE_TYPES, STATUS_META } from "./constants.ts";
import { HINDI } from "./hindi.ts";
import { getDictionary, translate } from "./i18n.ts";
import { TERMS } from "./terms.ts";

const TEXT = String.raw`"((?:[^"\\]|\\.)*[A-Za-z]{3}(?:[^"\\]|\\.)*)"`;
// t("…"), errors, messages and label-like properties, and <T>…</T>.
const PATTERNS = [
  String.raw`\b(?:t|translate|run|set\w*Error|new Error)\(\s*${TEXT}`,
  String.raw`\b(?:title|description|label|help|helper|hint|short|body):\s*${TEXT}`,
  String.raw`\{${TEXT}\}\s*</T>`,
  String.raw`<T>([^<{]+)</T>`,
].map((pattern) => new RegExp(pattern, "g"));

test("every piece of interface text has Hindi", () => {
  const root = new URL("../components/", import.meta.url);
  const files = readdirSync(root, { recursive: true }).filter((file) => file.endsWith(".tsx"));
  const sources = [
    ...files.map((file) => new URL(file.replaceAll("\\", "/"), root)),
    new URL("../app/page.tsx", import.meta.url),
    new URL("../app/terms/page.tsx", import.meta.url),
    ...["files", "local"].map((name) => new URL(`./data/${name}.ts`, import.meta.url)),
  ].map((url) => readFileSync(url, "utf8"));
  const found = sources.flatMap((source) =>
    PATTERNS.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1])),
  );
  assert.ok(found.length > 400, `only found ${found.length}`);
  const missing = [...found, ...DOCUMENT_TYPES, ...INDIAN_STATES, ...LICENCE_TYPES, ...Object.values(STATUS_META).map((meta) => meta.label)]
    .filter((text) => !(text in HINDI) && !/^use\w+ must be used/.test(text));
  assert.deepEqual([...new Set(missing)], []);
  for (const category of CATEGORIES) assert.ok(getDictionary("hi").categories[category], category);
});

test("the terms have the same headings and lists in both languages", () => {
  const shape = (text) => text.split("\n").map((line) => line.match(/^(## \d+\.|- )?/)[0] || Boolean(line));
  assert.deepEqual(shape(TERMS.hi), shape(TERMS.en));
});

test("Hindi keeps the same blanks to fill in", () => {
  const blanks = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [english, hindi] of Object.entries(HINDI)) {
    assert.deepEqual(blanks(hindi), blanks(english), english);
  }
  assert.equal(translate("hi", "{count} days ago", { count: 3 }), "3 दिन पहले");
  assert.equal(translate("en", "{count} days ago", { count: 3 }), "3 days ago");
  assert.equal(translate("hi", "Database says no"), "Database says no");
});
