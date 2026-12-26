// Turns the two result tables of the streaming-vector-bench README into the JSON that the research page reads.
// The tables sit between <!-- table:100k --> or <!-- table:1m --> and <!-- /table -->.
//
//     node scripts/streaming-vector-bench-tables.mjs <path to the benchmark's README.md>
//
// Cells are copied as they are. A missing value ("none", "no result", or an empty cell) becomes "no result", never 0.
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../src/data/streaming-vector-bench.json", import.meta.url);
const [readme] = process.argv.slice(2);
if (!readme) throw new Error("usage: node scripts/streaming-vector-bench-tables.mjs <README.md>");
const text = readFileSync(readme, "utf8");

const sizes = {};
for (const size of ["100k", "1m"]) {
  const block = text.match(new RegExp(`<!-- table:${size} -->\\n([\\s\\S]*?)<!-- /table -->`));
  if (!block) throw new Error(`no table:${size} block in ${readme}`);
  const [columns, rule, ...rows] = block[1]
    .trim()
    .split("\n")
    .map((line) =>
      line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.replaceAll("\u00a0", " ").trim()),
    );
  if (!rule?.every((cell) => cell === "---") || !rows.length) throw new Error(`table:${size} holds no table`);
  sizes[size] = {
    columns,
    rows: rows.map((row) => {
      if (row.length !== columns.length) throw new Error(`table:${size}: a row of ${row[0]} has ${row.length} cells`);
      // "none" is a real answer in "limits missed" and a missing value anywhere else.
      return row.map((cell, i) =>
        cell === "" || (cell === "none" && columns[i] !== "limits missed") ? "no result" : cell,
      );
    }),
  };
}

writeFileSync(OUT, `${JSON.stringify({ sizes }, null, 2)}\n`);
for (const [size, { rows }] of Object.entries(sizes)) {
  const missing = rows.filter((row) => row.includes("no result")).map((row) => row[0]);
  console.log(`${size}: ${rows.length} rows${missing.length ? `; no result in: ${missing.join(", ")}` : ""}`);
}
