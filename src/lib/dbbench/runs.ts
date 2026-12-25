import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BenchmarkDataset } from "@/components/editorial-sections";
import type { ProjectEditorialBodyBlock } from "@/lib/projects/types";

// The MMDBBench pages read one page model per run, src/data/dbbench/<YY.MM>.json, built by experiments/page_build.py in
// humemai/mmdbbench (spec: experiments/PAGE-SPEC-v2.md there) and copied here unchanged. The site types no number and no lane text:
// the sections, the notes and the tables all come from the model. /research/mmdbbench is the latest run; /research/mmdbbench/<YY.MM> is
// that run as published (humemai/mmdbbench#254).
const DIR = join(process.cwd(), "src", "data", "dbbench");

export type DbbenchSection = {
  id: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  body: ProjectEditorialBodyBlock[];
};

export type DbbenchPageModel = {
  schema: number;
  run: string;
  latest: boolean;
  earlier_runs: string[];
  newer_run: string | null;
  banner: string | null;
  sections: DbbenchSection[];
  dataset: BenchmarkDataset;
};

const key = (name: string) => name.split(".").map(Number);

/** Run names, oldest first. */
export function dbbenchRunNames(): string[] {
  if (!existsSync(DIR)) return []; // no run is published
  return readdirSync(DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -5))
    .sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
        if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
      }
      return 0;
    });
}

export function loadDbbenchRun(name: string): DbbenchPageModel | undefined {
  if (!dbbenchRunNames().includes(name)) return undefined;
  return JSON.parse(readFileSync(join(DIR, `${name}.json`), "utf8")) as DbbenchPageModel;
}

export function loadLatestDbbenchRun(): DbbenchPageModel | undefined {
  const names = dbbenchRunNames();
  return names.length > 0 ? loadDbbenchRun(names[names.length - 1]) : undefined;
}
