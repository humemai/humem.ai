// Checks the MMDBBench page models in src/data/dbbench/ (built by experiments/page_build.py in humemai/mmdbbench): the file name is the
// run name, section ids and titles are unique, every in-page link has a section, every link is https or site-relative, every table block
// has its table, no string holds a markdown table, and no em dash. Runs in `npm run build`. Reachability of the links is checked daily by
// humemai/mmdbbench (tools/check_live_page.py).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "src", "data", "dbbench");
const problems = [];
const texts = (block) => {
  if (typeof block === "string") return [block];
  if (block.type === "details") return [block.summary, ...block.body.flatMap(texts)];
  if (block.type === "notRun") return [block.text];
  return [];
};

// No folder: no run is published.
for (const file of (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.endsWith(".json"))) {
  const model = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const where = (msg) => problems.push(`${file}: ${msg}`);
  if (model.schema !== 1) where(`schema ${model.schema} is not 1`);
  if (`${model.run}.json` !== file) where(`run ${model.run} does not match the file name`);
  const ids = model.sections.map((s) => s.id);
  const titles = model.sections.map((s) => s.title);
  for (const list of [ids, titles])
    for (const item of new Set(list.filter((x, i) => list.indexOf(x) !== i))) where(`duplicate ${item}`);
  const tableIds = new Set(model.dataset.tables.map((t) => t.id));
  const all = [model.banner ?? ""];
  for (const section of model.sections) {
    for (const block of section.body) {
      all.push(...texts(block));
      if (typeof block === "object" && block.type === "benchmarkTable" && !tableIds.has(block.tableId))
        where(`${section.id}: no table ${block.tableId}`);
    }
  }
  for (const text of all) {
    if (/^\|.*\|\s*$/m.test(text) && /^\|[\s:-]+\|/m.test(text)) where(`markdown table in: ${text.slice(0, 50)}`);
    if (text.includes("—")) where(`em dash in: ${text.slice(0, 50)}`);
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (target.startsWith("#")) {
        if (!ids.includes(target.slice(1))) where(`link ${target} has no section`);
      } else if (!target.startsWith("https://") && !target.startsWith("/"))
        where(`link ${target} is not https or site-relative`);
    }
  }
}
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("dbbench pages: ok");
