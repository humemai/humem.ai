// MMDBBench: the benchmark as its own project, rendered at /research/mmdbbench (the latest run) and /research/mmdbbench/<YY.MM> (one
// run as published). The sections of a run's page come from the run's page model (src/lib/dbbench/runs.ts, src/data/dbbench/), built by
// humemai/mmdbbench; this file holds only what is the project's own: its card text, its image and its links.

import type { Project } from "../types";
import { dbbenchDocsUrl, dbbenchIssuesUrl, dbbenchMethodologyUrl, dbbenchRepoUrl } from "../shared";

export const dbbench: Project = {
  slug: "mmdbbench",
  title: "MMDBBench",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Rules and code.",
    // Shown while no run is published (src/data/dbbench/ is empty); a run's page model replaces these sections.
    sections: [
      {
        id: "results",
        navLabel: "Results",
        eyebrow: "Results",
        title: "All databases are being measured again.",
        body: [
          "MMDBBench is an open benchmark of multi-model databases. Multi-model databases and the single-model databases built for each data model run the same tasks on the same machine, across tables, documents, graphs, key-values, vectors, text search, and time series.",
          "All of the databases are being measured again, with the whole standard test suites. The new results will be published on this page.",
          `Earlier results are archived in the [releases on GitHub](${dbbenchRepoUrl}/releases) and on Zenodo ([10.5281/zenodo.23481288](https://doi.org/10.5281/zenodo.23481288)). The files of run 26.12 are in the [history of the repository](${dbbenchRepoUrl}/tree/b391f8c16c167904cbff2ffdcc86e246793ad0ca/experiments). The [methodology](${dbbenchMethodologyUrl}) says how results are measured.`,
        ],
      },
    ],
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
