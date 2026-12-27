// Combine the README findings and tables, full memory figures, and individual run timings for the research page.
// The README gives peak memory. The full tables in docs/results.md also give memory after the stream ends.
//
//     node scripts/streaming-vector-bench-tables.mjs <path to the benchmark's README.md>
//
// Cells are copied as they are. A missing value ("none", "no result", or an empty cell) becomes "no result", never 0.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const OUT = new URL("../src/data/streaming-vector-bench.json", import.meta.url);
const [readme] = process.argv.slice(2);
if (!readme) throw new Error("usage: node scripts/streaming-vector-bench-tables.mjs <README.md>");
const text = readFileSync(readme, "utf8").replaceAll("\r\n", "\n");

// The list, and the one paragraph after it, end at the next heading. A finding is one line; anything else stops the script.
const section = text.match(/^### What stands out\n\n([\s\S]*?)\n\n(.+)\n\n#/m);
const lines = section?.[1].split("\n");
if (!lines?.every((line) => line.startsWith("- ")) || section[2].startsWith("- "))
  throw new Error(`"### What stands out" in ${readme} is not a list of one-line findings with one paragraph after it`);

// Counts come from the rows below. Omit findings with figures from libraries that stopped in either test.
// Review these headings and their contents when refreshing from a new release.
const titles = ["Shortest waits: SVS and DiskANN3", "Peak memory differs by a factor of six."];
const findings = titles
  .map((title) => {
    const matches = lines.filter((line) => line.startsWith(`- **${title}**`));
    if (matches.length !== 1) throw new Error(`Review the findings before refreshing: ${title}`);
    return matches[0];
  })
  .join("\n");

// Check the denominator and each stop against the release. A note without a count means every run stopped.
const results = join(dirname(readme), "results");
const folders = readdirSync(results);
const slidingWindow = new Map();
function checkCompletions(size, columns, rows) {
  const tests = ["write-heavy", "sliding window"];
  for (const row of rows) {
    const library = row[columns.indexOf("library")];
    const notes = row[columns.indexOf("notes")];
    const counts = row[columns.indexOf("runs")]?.split(" + ").map(Number);
    if (!notes || counts?.length !== 2) throw new Error(`Missing notes or run counts for ${library}`);
    const warnings = new Map();
    for (const note of notes === "none" ? [] : notes.split("; ")) {
      const match =
        /^(write-heavy|sliding window): could not keep up, stopped early(?: \((\d+) of (\d+) runs\))?$/.exec(note);
      if (!match || warnings.has(match[1])) throw new Error(`Check run warning for ${library}: ${note}`);
      warnings.set(match[1], match);
    }
    for (const [i, test] of tests.entries()) {
      const prefix = `${library.replace(/ \(reference\)$/, "")}-${size}-${i ? "aging" : "write"}-r`;
      const runs = folders.filter((f) => f.startsWith(prefix) && /^\d+$/.test(f.slice(prefix.length)));
      const total = runs.length;
      if (!total || total !== counts[i]) throw new Error(`Check published runs for ${prefix}`);
      const records = runs.map((run) => {
        const lines = readFileSync(join(results, run, "result.jsonl"), "utf8")
          .trim()
          .split("\n");
        const record = JSON.parse(lines.at(-1));
        const { ops, ops_done, aborted_at_op } = record;
        if (
          ![ops, ops_done, aborted_at_op].every(Number.isSafeInteger) ||
          ops <= 0 ||
          ops_done <= 0 ||
          ops_done > ops ||
          (aborted_at_op === 0 ? ops_done !== ops : aborted_at_op !== ops_done)
        )
          throw new Error(`Check operation counts for ${run}`);
        return record;
      });
      const stopped = records.filter((record) => record.aborted_at_op > 0).length;
      if (size === "1m" && test === "sliding window" && notes === "none" && !library.includes("(reference)")) {
        slidingWindow.set(library, records);
      }
      const warning = warnings.get(test);
      const expected = warning ? Number(warning[2] ?? total) : 0;
      if (expected !== stopped || Boolean(warning) !== stopped > 0 || Number(warning?.[3] ?? total) !== total)
        throw new Error(`Stop counts disagree for ${prefix}`);
    }
  }
}

function readTable(source, label) {
  const block = source.match(new RegExp(`<!-- ${label} -->\\n([\\s\\S]*?)<!-- /table -->`));
  if (!block) throw new Error(`Missing benchmark table: ${label}`);
  const [columns, rule, ...rows] = block[1]
    .trim()
    .split("\n")
    .map((line) => {
      if (!/^\|.*\|$/.test(line)) throw new Error(`${label}: a row without its outer pipes: ${line.slice(0, 40)}`);
      return line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.replaceAll("\u00a0", " ").trim());
    });
  if (!rule?.every((cell) => cell === "---") || !rows.length) throw new Error(`${label} holds no table`);
  for (const row of rows) {
    if (row.length !== columns.length) throw new Error(`${label}: a row of ${row[0]} has ${row.length} cells`);
  }
  if (new Set(columns).size !== columns.length || !columns.includes("library")) {
    throw new Error(`${label}: duplicate columns or missing library column`);
  }
  return { columns, rows };
}

// The full tables are sorted separately for each test. Match by library and take the median before the range.
const full = readFileSync(join(dirname(readme), "docs", "results.md"), "utf8").replaceAll("\r\n", "\n");
function addEndMemory(size, test, title, columns, rows) {
  const label = `full:${size}-${test}`;
  const detail = readTable(full, label);
  const library = detail.columns.indexOf("library");
  const end = detail.columns.indexOf("memory at the end, freed memory returned (MiB)");
  const peak = detail.columns.indexOf("peak memory in use (MiB)");
  const shortPeak = columns.indexOf(`${title}: peak memory (MiB)`);
  if ([peak, end, shortPeak].includes(-1)) throw new Error(`${label}: missing memory column`);
  const byName = new Map(detail.rows.map((row) => [row[library], row]));
  if (byName.size !== detail.rows.length) throw new Error(`${label}: duplicate library`);
  for (const row of rows) {
    const name = row[columns.indexOf("library")];
    const record = byName.get(name);
    if (!record || record[peak].split(" (")[0] !== row[shortPeak]) throw new Error(`${label}: check peak for ${name}`);
    row.push(record[end].split(" (")[0]);
    byName.delete(name);
  }
  if (byName.size) throw new Error(`${label}: unmatched libraries`);
  columns.push(`${title}: end memory (MiB)`);
}

const sizes = {};
for (const size of ["100k", "1m"]) {
  const { columns, rows } = readTable(text, `table:${size}`);
  addEndMemory(size, "write", "write-heavy", columns, rows);
  addEndMemory(size, "aging", "sliding window", columns, rows);
  checkCompletions(size, columns, rows);
  sizes[size] = {
    columns,
    rows: rows.map((row) => {
      // "none" is a real answer in "notes" and a missing value anywhere else.
      return row.map((cell, i) => (cell === "" || (cell === "none" && columns[i] !== "notes") ? "no result" : cell));
    }),
  };
}

// The first checkpoint is after calibration. The full table's back-to-back p99 includes later checkpoints too.
function medianUs(values, library) {
  if (values.length % 2 !== 1 || !values.every((value) => Number.isSafeInteger(value) && value > 0)) {
    throw new Error(`Check p99 values for ${library}`);
  }
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

function compareLatency() {
  const timings = Array.from(slidingWindow, ([library, runs]) => {
    if (runs.some((run) => run.checkpoints[0].op !== 0 || run.checkpoints[0].label !== "load")) {
      throw new Error(`Check initial checkpoint for ${library}`);
    }
    const initial = medianUs(
      runs.map((run) => run.checkpoints[0].idle_p99_us),
      library,
    );
    const call = medianUs(
      runs.map((run) => run.search.p99_us),
      library,
    );
    const due = medianUs(
      runs.map((run) => run.search.sched_p99_us),
      library,
    );
    const { columns, rows } = sizes["1m"];
    const row = rows.find((row) => row[columns.indexOf("library")] === library);
    const shown = row[columns.indexOf("sliding window: search p99 with waits (ms)")];
    // The benchmark prints tenths of a millisecond. Either neighboring tenth is valid at an exact midpoint.
    const printedUs = Math.round(Number(shown.replaceAll(",", "")) * 1000);
    if (!Number.isSafeInteger(printedUs) || Math.abs(due - printedUs) > 50) {
      throw new Error(`Check scheduled p99 for ${library}`);
    }
    return { library, initial, call, due, shown };
  });
  const selected = ["rabitq", "svs", "diskann3"].map((name) => timings.find((item) => item.library === name));
  const [first, second, third] = selected;
  if (
    !first ||
    !second ||
    !third ||
    timings.some(
      (item) => item !== first && (first.initial >= item.initial || first.call >= item.call || first.due <= item.due),
    ) ||
    second.due >= third.due ||
    timings.some((item) => item !== second && item !== third && item.due <= third.due)
  ) {
    throw new Error("Review the sliding window latency comparison before refreshing");
  }
  return selected.map(({ library, initial, call, shown }) => [
    library,
    (initial / 1000).toFixed(3),
    (call / 1000).toFixed(3),
    shown,
  ]);
}

const latency = compareLatency();
writeFileSync(OUT, `${JSON.stringify({ findings, latency, sizes }, null, 2)}\n`);
console.log(`${findings.split("\n").length} findings`);
for (const [size, { rows }] of Object.entries(sizes)) {
  const missing = rows.filter((row) => row.includes("no result")).map((row) => row[0]);
  console.log(`${size}: ${rows.length} rows${missing.length ? `; no result in: ${missing.join(", ")}` : ""}`);
}
