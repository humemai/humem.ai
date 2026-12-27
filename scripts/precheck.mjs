/* -------------------------------------------------------------------------
 * The slow checks that run on your machine before a push that touches pages,
 * links or layout. The fast ones (spacing, summary length, types, lint) are
 * already part of `npm run build`, which Vercel runs on every deploy; this adds
 * what needs a running server and a browser:
 *
 *   0. the vendored design system in public/brand still matches the hash in its
 *      VERSION.md (public/brand/verify.sh): a hand edit of the copy fails here
 *   1. lint and a production build (in its own directory, so a running dev
 *      server is left alone)
 *   2. every URL in scripts/legacy-urls.json answers 308 to its new page in
 *      one hop, and that page answers 200
 *   3. every URL in the sitemap answers 200, and the sitemap lists no /projects
 *   4. the six devices in docs/design/test-devices.md, affected pages on content PRs or every sitemap page in
 *      light and the core pages also in dark: no horizontal overflow, no console
 *      errors, cards on the index pages, one h1, no broken image, an alt on every
 *      image, and no illustration or figure cropped by the box it is shown in
 *
 *     npm run precheck
 *
 * Empty output is a failure, not a pass: every step prints what it counted.
 * Needs Chromium for step 4: set PLAYWRIGHT_CHROME, or have
 * ~/.cache/ms-playwright/chromium-1259 (docs/design/test-devices.md).
 * ------------------------------------------------------------------------- */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { affectedPages, modifiedFiles } from "./precheck-scope.mjs";

// A free port chosen by the OS for this run, so a server left behind by an earlier run can never be the one that answers.
const PORT = await new Promise((resolve, reject) => {
  const probe = createServer();
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});
const BASE = `http://localhost:${PORT}`;
const DIST = ".next-precheck";
const env = { ...process.env, NEXT_DIST_DIR: DIST };
const failures = [];
const fail = (message) => {
  failures.push(message);
  console.error(`  FAIL ${message}`);
};

function run(label, command, args) {
  console.log(`\n== ${label}`);
  const result = spawnSync(command, args, { stdio: "inherit", env });
  if (result.status !== 0) {
    console.error(`precheck: ${label} failed`);
    process.exit(1);
  }
}

// tsconfig.json includes .next/dev/types, the route types `next dev` writes. The precheck builds into DIST, so nothing cleans them: after a
// route is removed, a stale validator.ts still imports it and the typecheck of the build fails with TS2307. Only the precheck clears them;
// the next `next dev` writes them again, so normal dev builds are unchanged.
// tsconfig.json also includes .next/types (a plain `next build`) and .next-gate/types; those belong to other builds and
// can hold routes this build no longer has, so the same clearing applies to every type directory except the one this build writes.
const STALE_TYPES = [".next/dev/types", ".next/types", ".next-gate/types", ".next-precheck/dev/types"];
for (const dir of STALE_TYPES) {
  rmSync(dir, { recursive: true, force: true });
  if (existsSync(dir)) {
    console.error(`precheck: ${dir} could not be removed`);
    process.exit(1);
  }
}
console.log(`\n== stale route types cleared: ${STALE_TYPES.join(", ")}`);

run("design-system copy", "bash", ["public/brand/verify.sh"]);
run("lint", "npm", ["run", "lint"]);
run("build", "npm", ["run", "build"]);

console.log("\n== server");
// Next keeps its optimized images keyed by URL, not by file content, so an image that was replaced in place keeps
// being served from the last run. Step 4 has to see the files as they are.
rmSync(`${DIST}/cache/images`, { recursive: true, force: true });
const server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { env, stdio: "ignore", detached: true });
// The child's exit before the check ends means the server we started is not the one answering.
let serverExit = null;
server.on("exit", (code, signal) => {
  serverExit = `code ${code}, signal ${signal}`;
});
server.on("error", (err) => {
  serverExit = String(err);
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {}
};
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));

let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (serverExit !== null) break;
  up = await fetch(BASE)
    .then((r) => r.ok)
    .catch(() => false);
}
if (serverExit !== null) {
  console.error(`precheck: next start exited (${serverExit}) before it answered`);
  process.exit(1);
}
if (!up) {
  console.error("precheck: the server did not start");
  process.exit(1);
}
console.log(`  up on ${BASE} (pid ${server.pid})`);

const get = (path) => fetch(BASE + path, { redirect: "manual" });
const location = (res) => (res.headers.get("location") ?? "").replace(BASE, "");

console.log("\n== old URLs (scripts/legacy-urls.json)");
const ledger = JSON.parse(readFileSync("scripts/legacy-urls.json", "utf8")).redirects;
for (const { from, to } of ledger) {
  const allowed = Array.isArray(to) ? to : [to];
  const res = await get(from);
  const target = location(res);
  if (res.status !== 308) fail(`${from}: answered ${res.status}, want 308`);
  else if (!allowed.includes(target)) fail(`${from}: went to ${target}, want ${allowed.join(" or ")}`);
  else {
    const dest = await get(target);
    if (dest.status !== 200) fail(`${from}: ${target} answered ${dest.status}, want 200 (a chain?)`);
  }
}
console.log(`  ${ledger.length} old URLs checked`);

console.log("\n== sitemap");
const sitemap = await (await get("/sitemap.xml")).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname || "/");
if (paths.length < 10) fail(`sitemap lists only ${paths.length} URLs`);
const html = new Map();
for (const path of paths) {
  if (path.startsWith("/projects")) fail(`sitemap lists ${path}`);
  const res = await get(path);
  if (process.env.PRECHECK_BASE) html.set(path, await res.text());
  if (res.status !== 200) fail(`${path}: answered ${res.status}, want 200`);
}
console.log(`  ${paths.length} sitemap URLs checked`);

console.log("\n== devices, light and dark");
let selected = [];
if (process.env.PRECHECK_BASE) {
  try {
    const files = modifiedFiles(process.env.PRECHECK_BASE);
    // This core page can be absent from the sitemap while the benchmark is unlisted.
    if (files.some((file) => file.startsWith("public/")) && !html.has("/research/mmdbbench")) {
      const response = await get("/research/mmdbbench");
      if (!response.ok) throw new Error("Cannot check MMDBBench image references");
      html.set("/research/mmdbbench", await response.text());
    }
    selected = await affectedPages(files, html);
  } catch (error) {
    console.warn("Cannot determine affected pages. Running all browser checks.", error);
  }
}
console.log(selected.length ? `  affected pages: ${selected.join(", ")}` : "  full browser suite");
const render = spawnSync(
  "uv",
  ["run", "--no-project", "--with", "playwright==1.66.0", "python", "scripts/precheck-render.py", BASE, ...selected],
  { stdio: "inherit", env },
);
if (render.status !== 0) fail("the rendered check failed");

if (serverExit !== null)
  fail(`next start exited during the checks (${serverExit}): the answers above may not be this build's`);
stop();
if (failures.length) {
  console.error(`\nprecheck: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log("\nprecheck: ok. Say in the PR which steps ran.");
