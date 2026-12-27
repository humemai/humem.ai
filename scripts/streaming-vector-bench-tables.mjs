// Turns the findings and the two result tables of the streaming-vector-bench README into the JSON that the research page
// reads. The findings are the list under "### What stands out", so they change together with the tables.
// The tables sit between <!-- table:100k --> or <!-- table:1m --> and <!-- /table -->.
//
//     node scripts/streaming-vector-bench-tables.mjs <path to the benchmark's README.md>
//
// Cells are copied as they are. A missing value ("none", "no result", or an empty cell) becomes "no result", never 0.
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../src/data/streaming-vector-bench.json", import.meta.url);
const [readme] = process.argv.slice(2);
if (!readme) throw new Error("usage: node scripts/streaming-vector-bench-tables.mjs <README.md>");
const text = readFileSync(readme, "utf8").replaceAll("\r\n", "\n");

// The list, and the one paragraph after it, end at the next heading. A finding is one line; anything else stops the script.
const section = text.match(/^### What stands out\n\n([\s\S]*?)\n\n(.+)\n\n#/m);
const findings = section?.[1];
if (!findings?.split("\n").every((line) => line.startsWith("- ")) || section[2].startsWith("- "))
  throw new Error(`"### What stands out" in ${readme} is not a list of one-line findings with one paragraph after it`);

const sizes = {};
for (const size of ["100k", "1m"]) {
  const block = text.match(new RegExp(`<!-- table:${size} -->\\n([\\s\\S]*?)<!-- /table -->`));
  if (!block) throw new Error(`no table:${size} block in ${readme}`);
  const [columns, rule, ...rows] = block[1]
    .trim()
    .split("\n")
    .map((line) => {
      if (!/^\|.*\|$/.test(line)) throw new Error(`table:${size}: a row without its outer pipes: ${line.slice(0, 40)}`);
      return line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.replaceAll("\u00a0", " ").trim());
    });
  if (!rule?.every((cell) => cell === "---") || !rows.length) throw new Error(`table:${size} holds no table`);
  sizes[size] = {
    columns,
    rows: rows.map((row) => {
      if (row.length !== columns.length) throw new Error(`table:${size}: a row of ${row[0]} has ${row.length} cells`);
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
