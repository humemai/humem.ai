import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// A pull_request checkout is the proposed merge. Its first parent must be the base from the event.
// Compare the whole PR, including earlier pushes. Treat moves as deletion + addition.
export function modifiedFiles(base) {
  if (!base || !/^[0-9a-f]{40}$/.test(base)) return [];
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  if (git("rev-parse", "HEAD^1").trim() !== base) return [];
  const fields = git("diff", "--no-renames", "--name-status", "-z", base, "HEAD", "--").split("\0");
  if (fields.pop() !== "" || fields.length % 2 !== 0) return [];
  const files = [];
  for (let i = 0; i < fields.length; i += 2) {
    if (fields[i] !== "M") return [];
    files.push(fields[i + 1]);
  }
  return files;
}

// Only narrow the browser pass if every modified file has known consumers. A missing route or
// an unfamiliar file switches the whole batch back to the full pass, never to an empty run.
export async function affectedPages(files, html) {
  const pages = new Set();
  for (const file of files) {
    const news = file.match(/^src\/content\/news\/\d{4}-\d{2}-\d{2}-([a-z0-9-]+)\.mdx$/);
    const item = file.match(/^src\/lib\/projects\/items\/([a-z0-9-]+)\.ts$/);
    if (news) {
      pages.add("/");
      pages.add("/news");
      pages.add(`/news/${news[1]}`);
    } else if (item || file === "src/data/streaming-vector-bench.json") {
      const id = item?.[1] ?? "streaming-vector-bench";
      const { projectPath, projectSections } = await import("../src/lib/projects/sections.ts");
      if (!Object.hasOwn(projectSections, id)) return [];
      const source = readFileSync(`src/lib/projects/items/${id}.ts`, "utf8");
      const slugs = [...source.matchAll(/^  slug: "([^"]+)",$/gm)];
      if (slugs.length !== 1 || slugs[0][1] !== id) return [];
      // A project may have a card in both sections.
      pages.add("/");
      pages.add("/research");
      pages.add("/software");
      pages.add(projectPath(id));
    } else if (/^public\/(?:news|images\/(?:papers|projects))\/[\w./-]+\.(?:png|jpe?g|svg|webp|avif)$/.test(file)) {
      // The same asset can appear in several posts. Next's image loader encodes the path in a query.
      const url = file.slice("public".length);
      const encoded = encodeURIComponent(url);
      const consumers = [...html].filter(([, body]) => body.includes(url) || body.includes(encoded));
      if (!consumers.length) return [];
      for (const [route] of consumers) pages.add(route);
    } else {
      return [];
    }
  }
  return [...pages].every((route) => html.has(route)) ? [...pages] : [];
}
