import assert from "node:assert/strict";
import { test } from "node:test";
import { affectedPages, modifiedFiles } from "./precheck-scope.mjs";

const article = "src/content/news/2024-10-24-youtube.mdx";
const project = "src/lib/projects/items/arcadedb-software.ts";
const results = "src/data/streaming-vector-bench.json";
const image = "/news/2024-10-24/screenshot.png";
const html = new Map([
  ["/", ""],
  ["/news", `<img src="/_next/image?url=${encodeURIComponent(image)}&w=800">`],
  ["/news/youtube", `<img src="${image}">`],
  ["/news/another", `<img src="${image}">`],
  ["/software", ""],
  ["/research", ""],
  ["/software/arcadedb", ""],
  ["/research/streaming-vector-bench", ""],
]);

test("select an edited article, the news listing and home", async () => {
  assert.deepEqual(await affectedPages([article], html), ["/", "/news", "/news/youtube"]);
});

test("use canonical project routes and include both card indexes without duplicates", async () => {
  assert.deepEqual(await affectedPages([project, results], html), [
    "/",
    "/research",
    "/software",
    "/software/arcadedb",
    "/research/streaming-vector-bench",
  ]);
});

test("include every page reusing a replaced image, including optimized images", async () => {
  assert.deepEqual(await affectedPages([`public${image}`], html), ["/news", "/news/youtube", "/news/another"]);
});

test("full suite for missing base, unknown paths, empty selections and shared changes", async () => {
  assert.deepEqual(modifiedFiles(""), []);
  assert.deepEqual(modifiedFiles("HEAD"), []);
  assert.deepEqual(await affectedPages([], html), []);
  for (const other of [
    "src/app/globals.css",
    "src/lib/projects/items/index.ts",
    "src/lib/projects/items/dbbench.ts",
    "src/components/project-rail.tsx",
    "package-lock.json",
    "public/news/unused.png",
    "src/content/news/2026-01-01-unlisted.mdx",
    "scripts/precheck.mjs",
    "src/lib/projects/sections.ts",
  ]) {
    assert.deepEqual(await affectedPages([article, other], html), [], other);
  }
  assert.deepEqual(await affectedPages([article], new Map([["/news/youtube", ""]])), []);
});
