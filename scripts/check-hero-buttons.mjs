/* -------------------------------------------------------------------------
 * The button rule of humemai/design-system (README, "Buttons and links"), checked.
 *
 * The first two `links` of a project are its hero buttons, and the first one is
 * primary. Software: documentation first, else the repository. Research: paper
 * first, else the repository. News posts: at most one primary hero action (an
 * action with no `variant: secondary` renders as primary). Runs before
 * `next build`.
 *
 *     node scripts/check-hero-buttons.mjs
 * ------------------------------------------------------------------------- */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import matter from "gray-matter";
import ts from "typescript";

// The items build their URLs from constants, so read the values, not the source text.
const loaded = new Map();
function load(file) {
  const path = resolve(file);
  if (!loaded.has(path)) {
    const loadedModule = { exports: {} };
    loaded.set(path, loadedModule);
    if (path.endsWith(".json")) {
      loadedModule.exports = JSON.parse(readFileSync(path, "utf8"));
      return loadedModule.exports;
    }
    const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const require = (id) => load(resolve(dirname(path), id.endsWith(".json") ? id : `${id}.ts`));
    new Function("require", "module", "exports", outputText)(require, loadedModule, loadedModule.exports);
  }
  return loaded.get(path).exports;
}

const { projectSections } = load("src/lib/projects/sections.ts");
const { linkKind } = load("src/lib/projects/links.ts");
const projects = Object.values(load("src/lib/projects/items/index.ts"));
const problems = [];

for (const slug of Object.keys(projectSections)) {
  if (!projects.some((project) => project.slug === slug)) problems.push(`${slug}: not found in items/index.ts`);
}

for (const { slug, links } of projects) {
  const section = projectSections[slug];
  const [first, ...rest] = links.map((link) => linkKind(link.href));
  const main = section === "software" ? "docs" : "paper";
  const primary = [first, ...rest].includes(main) ? main : "repository";
  if (first !== primary) {
    problems.push(`${slug}: the first link is ${first}; a ${section} page puts its ${primary} first`);
    continue;
  }
  const second = rest[0];
  if (!second) continue;
  let wanted;
  if (primary !== "repository" && rest.includes("repository")) wanted = "repository";
  else if (section === "research" && rest.includes("docs")) wanted = "docs";
  if (wanted && second !== wanted) problems.push(`${slug}: the second link is ${second}; put the ${wanted} second`);
  else if (second === "sibling" && rest.some((kind) => kind !== "sibling")) {
    problems.push(`${slug}: the sibling page is second although the page has another link for that button`);
  }
}

const NEWS = "src/content/news";
const posts = readdirSync(NEWS).filter((name) => name.endsWith(".mdx"));
for (const file of posts) {
  const actions = matter(readFileSync(`${NEWS}/${file}`, "utf8")).data.heroActions ?? [];
  const count = actions.filter((action) => action.variant !== "secondary").length;
  if (count > 1) problems.push(`${file}: ${count} primary hero actions; set variant: secondary on all but one`);
}

if (!projects.length || !posts.length) problems.push("nothing to check: no projects or no news posts found");

if (problems.length) {
  console.error(`hero buttons: the button rule is broken (see AGENTS.md)\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`hero buttons: ok (${projects.length} projects, ${posts.length} news posts)`);
