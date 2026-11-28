// Run: node --test lib/helpers.test.mjs   (Node 23.6+ strips the TypeScript types itself)
import assert from "node:assert/strict";
import test from "node:test";
import { localeFromAcceptLanguage } from "./locale.ts";
import { pageItems } from "./search-params.ts";

test("pageItems lists every page when there are few", () => {
  assert.deepEqual(pageItems(2, 5), [1, 2, 3, 4, 5]);
});

test("pageItems keeps first, last and neighbours, marking gaps", () => {
  assert.deepEqual(pageItems(1, 20), [1, 2, "gap", 20]);
  assert.deepEqual(pageItems(10, 20), [1, "gap", 9, 10, 11, "gap", 20]);
  assert.deepEqual(pageItems(20, 20), [1, "gap", 19, 20]);
});

test("localeFromAcceptLanguage picks the first supported language", () => {
  assert.equal(localeFromAcceptLanguage("vi-VN,vi;q=0.9,en;q=0.8"), "vi");
  assert.equal(localeFromAcceptLanguage("fr-FR, ja;q=0.7"), "ja");
  assert.equal(localeFromAcceptLanguage("de-DE"), "en");
  assert.equal(localeFromAcceptLanguage(null), "en");
});

test("shortCategoryNames strips the ceremony prefix but keeps Best", async () => {
  const { shortCategoryNames } = await import("./awards.ts");
  assert.deepEqual(
    shortCategoryNames(["Academy Award for Best Picture", "Academy Award for Best Director", "Academy Award for Best Writing, Original Screenplay"]),
    ["Best Picture", "Best Director", "Best Writing, Original Screenplay"],
  );
  assert.deepEqual(shortCategoryNames(["Giải Oscar cho Phim hay nhất", "Giải Oscar cho Đạo diễn xuất sắc nhất", "Giải Oscar cho biên tập"]), ["Phim hay nhất", "Đạo diễn xuất sắc nhất", "Biên tập"]);
  assert.deepEqual(shortCategoryNames(["Golden Bear", "Silver Bear for Best Actor", "Silver Bear Grand Jury Prize"]), ["Golden Bear", "Silver Bear for Best Actor", "Silver Bear Grand Jury Prize"]);
});
