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

test("memoCache reuses hits, evicts the oldest and forgets failures", async () => {
  const { memoCache } = await import("./memo.ts");
  const cache = memoCache(2, 60_000);
  let loads = 0;
  const load = (value) => () => { loads += 1; return Promise.resolve(value); };
  assert.equal(await cache("a", load(1)), 1);
  assert.equal(await cache("a", load(99)), 1);
  assert.equal(loads, 1);
  await cache("b", load(2));
  await cache("c", load(3)); // evicts "a"
  assert.equal(await cache("a", load(4)), 4);
  await assert.rejects(cache("x", () => Promise.reject(new Error("down"))));
  assert.equal(await cache("x", load(5)), 5);
});

test("excerpt cuts at a word boundary and keeps short text", async () => {
  const { excerpt } = await import("./text.ts");
  assert.equal(excerpt("short", 10), "short");
  assert.equal(excerpt("one two three four", 10), "one two…");
  assert.equal(excerpt("abcdefghijkl", 5), "abcde…");
});

test("localizedPath and splitLocalePath round-trip", async () => {
  const { localizedPath, splitLocalePath } = await import("./locale.ts");
  assert.equal(localizedPath("/movie/1", "en"), "/movie/1");
  assert.equal(localizedPath("/movie/1", "vi"), "/vi/movie/1");
  assert.equal(localizedPath("/", "ja"), "/ja");
  assert.deepEqual(splitLocalePath("/vi/movie/1"), { locale: "vi", path: "/movie/1" });
  assert.deepEqual(splitLocalePath("/ja"), { locale: "ja", path: "/" });
  assert.deepEqual(splitLocalePath("/en/movie/1"), { locale: null, path: "/en/movie/1" });
  assert.deepEqual(splitLocalePath("/videos"), { locale: null, path: "/videos" });
  assert.deepEqual(splitLocalePath("/movie/1"), { locale: null, path: "/movie/1" });
});
