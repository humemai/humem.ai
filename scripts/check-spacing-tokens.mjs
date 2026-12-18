#!/usr/bin/env node
/*
 * Fail when a child of a prose column carries its own vertical margin.
 *
 * WHY THIS EXISTS. A prose column is a CSS GRID, and grid does not collapse
 * child margins. So a margin set on a child is ADDED to the container's gap,
 * silently, and only on the pages where that component is used. The number in
 * the stylesheet is not the number on the screen, which makes the defect
 * invisible in review: every component looks considered read on its own.
 *
 * Measured on the arcadedb project page, 2026-08-14, before the fix:
 *
 *     .body            grid, gap 1rem                            = 16px
 *     <p>              browser default 1em, not collapsed        -> 48px
 *     .benchmarkTable  margin 2.25rem                            -> 88px
 *     .figureGrid      margin 1rem                               -> 48px
 *     .bodyStack       same defect, different component           -> 48px
 *
 * Five separations on one page, from four components that each looked fine.
 * The rule now is the one in globals.css: inside a prose column the gap is the
 * only vertical spacing, and headings are the single exception.
 *
 *     node scripts/check-spacing-tokens.mjs
 *
 * SCOPE, stated because a silent cap reads as coverage. This checks the prose
 * columns listed in PROSE_SELECTORS and nothing else. A full sweep of the
 * site's spacing found 137 literal values across 25 stylesheets (2.25rem,
 * 1.3rem, 0.9rem, 0.8rem, 2rem ... for the same job), so the wider codebase has
 * no spacing scale at all. That is real debt and it is NOT enforced here,
 * because normalising it would change the layout of every page and that is a
 * design decision, not a lint. This check covers the article bodies, where the
 * defect was actually visible to readers.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "src";

/* Vertical-margin properties. `gap` is deliberately NOT here: the gap is the
 * mechanism this contract relies on, and a container is allowed to set it. */
const VERTICAL_MARGIN = /^(margin|margin-top|margin-bottom|margin-block|margin-block-start|margin-block-end)$/;

const ZERO = new Set(["0", "0px", "auto", "0 auto", "inherit", "initial", "unset", "revert"]);

/* Headings and captions are allowed their own space: they are the deliberate
 * exception in the contract, and a caption belongs to its figure rather than
 * to the column. */
const EXEMPT_TARGET = /\b(h1|h2|h3|h4|h5|h6|figcaption|summary|Caption|Label|Lead|Title|Eyebrow)\b/;

/* Index of the bracket that closes the one at `open`, skipping quoted text, or -1. */
function closingIndex(text, open) {
  const pair = { "(": ")", "[": "]" };
  const stack = [pair[text[open]]];
  let quote = "";
  for (let i = open + 1; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") stack.push(pair[ch]);
    else if (ch === stack[stack.length - 1]) {
      stack.pop();
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

/* A selector list split at its top-level commas only: a comma inside :is(), :where(), :not() or an attribute selector belongs to one selector, and a bracket inside a quoted attribute value is text. */
function splitTopLevel(list) {
  const out = [];
  let cur = "";
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === "(" || ch === "[") {
      const end = closingIndex(list, i);
      const stop = end === -1 ? list.length - 1 : end;
      cur += list.slice(i, stop + 1);
      i = stop;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

/* :is(a, b) and :where(a, b) stand for several selectors: expand them so each alternative is judged alone. The alternative stays inside its own :is(), because it constrains the same element (`.body:is(section, article) > p`), it does not extend a class name. */
function expandMatches(selector, from = 0) {
  const m = /:(?:is|where|matches|-webkit-any|-moz-any)\(/.exec(selector.slice(from));
  if (!m) return [selector];
  const start = from + m.index;
  const open = start + m[0].length - 1;
  const end = closingIndex(selector, open);
  if (end === -1) return [selector];
  const head = selector.slice(0, start);
  const tail = selector.slice(end + 1);
  return splitTopLevel(selector.slice(open + 1, end)).flatMap((alt) =>
    expandMatches(`${head}${m[0]}${alt})${tail}`, start + m[0].length),
  );
}

/* A heading named only inside :not() is excluded, not targeted. */
function isExempt(selector) {
  let text = selector;
  for (let m = /:not\(/.exec(text); m; m = /:not\(/.exec(text)) {
    const open = m.index + m[0].length - 1;
    const end = closingIndex(text, open);
    text = text.slice(0, m.index) + (end === -1 ? "" : text.slice(end + 1));
  }
  return EXEMPT_TARGET.test(text);
}

/* Every selector of a list that is not a heading, caption or other exempt target. */
function eligibleSelectors(list) {
  return splitTopLevel(list)
    .flatMap((selector) => expandMatches(selector))
    .filter((x) => !isExempt(x));
}

/* What follows the first class and the modifiers on the same element (`.body.compact`, `.body:hover`, `.body[data-x]`). Non-empty means the rule reaches a descendant or sibling. */
function pastFirstCompound(selector) {
  let i = selector.match(/^\.[A-Za-z][\w-]*/)?.[0].length ?? 0;
  for (;;) {
    const m = /^(?:[.#][\w-]+|::?[\w-]+|\[)/.exec(selector.slice(i));
    if (!m) break;
    i += m[0].length;
    if (m[0] === "[") {
      const end = closingIndex(selector, i - 1);
      if (end === -1) return "";
      i = end + 1;
    } else if (selector[i] === "(") {
      const end = closingIndex(selector, i);
      if (end === -1) return "";
      i = end + 1;
    }
  }
  return selector.slice(i);
}

{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const cases = [
    [eligibleSelectors(".a h2, .b p, .c span"), [".b p", ".c span"]],
    [eligibleSelectors(".a:is(.x, .y) span, .b p"), [".a:is(.x) span", ".a:is(.y) span", ".b p"]],
    [eligibleSelectors(".a:where(.x, .y) p"), [".a:where(.x) p", ".a:where(.y) p"]],
    [eligibleSelectors(".a:not(.x, .y) p, .b h3"), [".a:not(.x, .y) p"]],
    [eligibleSelectors(".a > :is(p, h2)"), [".a > :is(p)"]],
    [eligibleSelectors(".a h1, .a h2, .a h3, .a h4, .a :is(p, h2)"), [".a :is(p)"]],
    [eligibleSelectors(".body:is(section, article) > p"), [".body:is(section) > p", ".body:is(article) > p"]],
    [eligibleSelectors('.a[title="x(y,z"] p, .b h3'), ['.a[title="x(y,z"] p']],
    [eligibleSelectors(".a :not(h2)"), [".a :not(h2)"]],
    [
      [
        ".body.compact",
        ".body:hover",
        '.body[data-x="a b"]',
        ".body.compact p",
        ".body > p",
        ".body>p",
        ".body :is(p, a)",
        ".body#main",
        ".body#main > p",
        ".body:is(section, article) > p",
        ".body:is(.x)",
      ].map((x) => pastFirstCompound(x).trim() !== ""),
      [false, false, false, true, true, true, true, false, true, true, false],
    ],
  ];
  cases.forEach(([got, want], i) => {
    if (!same(got, want)) {
      console.error(`spacing: self-test ${i} failed: ${JSON.stringify(got)} != ${JSON.stringify(want)}`);
      process.exit(1);
    }
  });
}

function* cssFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* cssFiles(p);
    else if (name.endsWith(".css")) yield p;
  }
}

function verticalParts(prop, value) {
  const parts = value.trim().split(/\s+(?![^(]*\))/);
  if (prop === "margin") {
    return parts.length === 1 ? [parts[0]] : [parts[0], parts[2] ?? parts[0]];
  }
  if (prop === "margin-block") {
    // margin-block takes block-start then block-end, so the second value is parts[1].
    return parts.length === 1 ? [parts[0]] : [parts[0], parts[1]];
  }
  return [parts[0]];
}

/* Which classes actually lay out their children? Read from the stylesheets
 * rather than listed by hand: a component that becomes a grid tomorrow is then
 * covered without anyone remembering to add it here. This is the whole point.
 * Margins are harmless in a BLOCK container, where they collapse; they are the
 * defect only in a grid or flex container, where they do not. */
function layoutContainers(file) {
  // PER FILE. A CSS module's class names are local to it, so `.content` is a
  // grid in content-page.module.css and a plain block in news.module.css. A
  // global name set conflated the two and reported the block one, which would
  // have taught the next reader to ignore this check.
  const set = new Set();
  const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  for (m = blockRe.exec(code); m !== null; m = blockRe.exec(code)) {
    if (!/display:\s*(grid|flex)/.test(m[2])) continue;
    for (const cls of m[1].matchAll(/\.([A-Za-z][\w-]*)/g)) set.add(cls[1]);
  }
  return set;
}

const files = [...cssFiles(ROOT)];

const findings = [];
for (const file of files) {
  const CONTAINERS = layoutContainers(file);
  const raw = readFileSync(file, "utf8");
  // An escape hatch that has to state a reason: a rule preceded or followed by
  // `/* spacing-ok: ... */` is exempt. Used for elements that are not in the
  // column's normal flow (floats, the stacked-table card layout), where the
  // margin is doing a different job than column rhythm.
  const okLines = new Set();
  raw.split("\n").forEach((l, i) => {
    if (/spacing-ok:/.test(l)) {
      okLines.add(i);
      okLines.add(i + 1);
      okLines.add(i + 2);
    }
  });
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  for (m = blockRe.exec(code); m !== null; m = blockRe.exec(code)) {
    const whole = m[1].trim().replace(/\s+/g, " ");
    if (whole.startsWith("@") || !whole) continue;
    const line = code.slice(0, m.index).split("\n").length;
    if ([...okLines].some((l) => Math.abs(l - line) <= 3)) continue;
    // A selector list is judged one selector at a time: one heading in the list must not exempt the others.
    for (const selector of eligibleSelectors(whole)) {
      // The FIRST class must be a layout container, and the selector must reach
      // past it: a container setting its own margin is spacing from its
      // surroundings, which is a different question and not this one.
      const first = selector.match(/^\.([A-Za-z][\w-]*)/);
      if (!first || !CONTAINERS.has(first[1])) continue;
      if (!pastFirstCompound(selector).trim()) continue;
      for (const decl of m[2].split(";")) {
        const d = decl.match(/^\s*([a-z-]+)\s*:\s*(.+)$/);
        if (!d) continue;
        const [, prop, value] = d;
        if (/float:\s*(left|right)/.test(m[2])) break; // out of flow
        if (!VERTICAL_MARGIN.test(prop)) continue;
        if (ZERO.has(value.trim())) continue;
        for (const part of verticalParts(prop, value)) {
          if (ZERO.has(part) || part === "0") continue;
          findings.push({ file, line, selector, prop, value: value.trim() });
        }
      }
    }
  }
}

/* ---------------------------------------------------------------------------
 * SECOND PASS: the rest of the site, baselined rather than enforced.
 *
 * The prose columns above are a hard rule. Everywhere else this site has no
 * spacing scale at all: a sweep on 2026-08-14 found 137 literal vertical values
 * across 25 stylesheets, with 2.25rem, 1.3rem, 0.9rem, 0.8rem, 2rem and 1rem
 * all doing the same job. Normalising them changes the layout of every page,
 * which is a design decision and not something a lint should force.
 *
 * So the existing values are RECORDED, and only NEW ones fail. The debt stops
 * growing without anyone having to redesign anything first, and the count in
 * the baseline file is a number that can be driven down deliberately.
 *
 *     node scripts/check-spacing-tokens.mjs --update-baseline
 *
 * Keyed by file + selector + property + value, never by line number, so moving
 * a rule does not read as a new violation.
 * ------------------------------------------------------------------------- */
const BASELINE = "scripts/spacing-baseline.json";
const TOKEN = /var\(--[\w-]+\)/;

const literals = new Set();
for (const file of files) {
  const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  for (m = blockRe.exec(code); m !== null; m = blockRe.exec(code)) {
    const selector = m[1].trim().replace(/\s+/g, " ");
    if (selector.startsWith("@")) continue;
    for (const decl of m[2].split(";")) {
      const d = decl.match(/^\s*([a-z-]+)\s*:\s*(.+)$/);
      if (!d) continue;
      const [, prop, value] = d;
      if (!/^(margin|margin-top|margin-bottom|margin-block|gap|row-gap)$/.test(prop)) continue;
      if (ZERO.has(value.trim())) continue;
      for (const part of verticalParts(prop, value)) {
        if (ZERO.has(part) || part === "0" || TOKEN.test(part)) continue;
        literals.add(`${file} :: ${selector} :: ${prop}: ${value.trim()}`);
      }
    }
  }
}

const wantUpdate = process.argv.includes("--update-baseline");
let baseline = [];
try {
  baseline = JSON.parse(readFileSync(BASELINE, "utf8")).accepted;
} catch {
  /* first run */
}

if (wantUpdate) {
  const baseline = JSON.stringify(
    {
      note:
        "Literal vertical spacing values that predate the token scale. New " +
        "ones fail the build; these are recorded so the debt is visible and " +
        "countable rather than growing. Drive the count down deliberately.",
      recorded: "2026-08-14",
      count: literals.size,
      accepted: [...literals].sort(),
    },
    null,
    2,
  );
  writeFileSync(BASELINE, `${baseline}\n`);
  console.log(`spacing: baseline written, ${literals.size} accepted literal(s)`);
  process.exit(0);
}

const known = new Set(baseline);
const fresh = [...literals].filter((k) => !known.has(k)).sort();

if (findings.length === 0 && fresh.length === 0) {
  console.log(`spacing: ok (prose columns clean; ${known.size} literals baselined)`);
  process.exit(0);
}

if (fresh.length) {
  console.error(`spacing: ${fresh.length} NEW literal vertical spacing value(s).`);
  console.error("Use a token from globals.css, or add one there. If the value is");
  console.error("genuinely intended, run with --update-baseline and say why in");
  console.error("the commit message.\n");
  for (const k of fresh) console.error(`  ${k}`);
  if (findings.length === 0) process.exit(1);
  console.error("");
}

console.error(`spacing: ${findings.length} vertical margin(s) inside a prose column.`);
console.error("A prose column is a grid: this margin ADDS to its gap, so the");
console.error("rendered spacing is not the number written here. Remove it and");
console.error("let the gap do the work, or change the gap.\n");
for (const f of findings) {
  console.error(`  ${f.file}:${f.line}\n      ${f.selector} { ${f.prop}: ${f.value} }`);
}
process.exit(1);
