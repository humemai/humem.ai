// Turns the findings and the two result tables of the streaming-vector-bench README into the JSON that the research page
// reads. The findings are the list under "### What stands out", so they change together with the tables.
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
const findings = section?.[1];
if (!findings?.split("\n").every((line) => line.startsWith("- ")) || section[2].startsWith("- "))
  throw new Error(`"### What stands out" in ${readme} is not a list of one-line findings with one paragraph after it`);

// The summary tells us which tests stopped early. Only the raw checkpoints tell us whether recall
// was ever measured after the initial build. Use the published result folders, including replacement runs.
const results = join(dirname(readme), "results");
const folders = readdirSync(results);
function initialChecksOnly(size, columns, rows) {
  const keys = [];
  for (const row of rows) {
    const library = row[columns.indexOf("library")];
    const notes = row[columns.indexOf("notes")];
    // The benchmark writes "none" for a completed row. Missing status must not silently imply completion.
    if (!notes || notes === "no result") throw new Error(`table:${size}: missing run notes for ${library}`);
    if (notes === "none") continue;
    const counts = row[columns.indexOf("runs")].split(" + ").map(Number);
    for (const note of notes.split("; ")) {
      const match = /^(write-heavy|sliding window): could not keep up, stopped early(?: \(\d+ of \d+ runs\))?$/.exec(
        note,
      );
      if (!match) throw new Error(`Handle this warning before refreshing the page: ${note}`);
      const write = match[1] === "write-heavy";
      const prefix = `${library.replace(/ \(reference\)$/, "")}-${size}-${write ? "write" : "aging"}-r`;
      const runs = folders.filter((f) => f.startsWith(prefix) && /^\d+$/.test(f.slice(prefix.length)));
      if (!runs.length || runs.length !== counts[write ? 0 : 1]) throw new Error(`Check published runs for ${prefix}`);
      const initial = runs.map((run) => {
        const lines = readFileSync(join(results, run, "result.jsonl"), "utf8")
          .trim()
          .split("\n");
        const { checkpoints } = JSON.parse(lines.at(-1));
        if (checkpoints[0]?.op !== 0) throw new Error(`Missing initial checkpoint in ${run}`);
        return checkpoints.length === 1;
      });
      if (initial.every(Boolean)) keys.push(`${library}:${match[1]}`);
    }
  }
  return keys;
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
  sizes[size] = {
    initialOnly: initialChecksOnly(size, columns, rows),
    columns,
    rows: rows.map((row) => {
      // "none" is a real answer in "notes" and a missing value anywhere else.
      return row.map((cell, i) => (cell === "" || (cell === "none" && columns[i] !== "notes") ? "no result" : cell));
    }),
  };
}

writeFileSync(OUT, `${JSON.stringify({ findings, sizes }, null, 2)}\n`);
console.log(`${findings.split("\n").length} findings`);
for (const [size, { rows }] of Object.entries(sizes)) {
  const missing = rows.filter((row) => row.includes("no result")).map((row) => row[0]);
  console.log(`${size}: ${rows.length} rows${missing.length ? `; no result in: ${missing.join(", ")}` : ""}`);
}
