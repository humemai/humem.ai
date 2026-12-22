// MMDBBench: the benchmark as its own project, rendered at /research/mmdbbench (the latest run) and /research/mmdbbench/<YY.MM> (one
// run as published). The sections of the page come from the run's page model (src/lib/dbbench/runs.ts, src/data/dbbench/), built by
// humemai/mmdbbench; this file holds only what is the project's own: its card text, its image and its links.

import type { Project } from "../types";
import { dbbenchDocsUrl, dbbenchIssuesUrl, dbbenchRepoUrl } from "../shared";

export const dbbench: Project = {
  slug: "mmdbbench",
  title: "MMDBBench",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Rules and code.",
    sections: [],
  },
  summary:
    "An open benchmark of multi-model databases: one engine for tables, documents, graphs, key-values, vectors, text, and time series, with specialist databases as baselines.",
  image: {
    src: "/images/projects/project-dbbench.png",
    alt: "Illustration for MMDBBench, an open benchmark of multi-model databases",
  },
  problem: "",
  solution: "",
  impact: "",
  links: [
    { label: "GitHub", href: dbbenchRepoUrl },
    { label: "Documentation", href: dbbenchDocsUrl },
    { label: "Report a wrong setting", href: dbbenchIssuesUrl },
  ],
};
