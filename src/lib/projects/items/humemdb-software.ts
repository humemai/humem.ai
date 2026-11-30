import type { Project } from "../types";
import { humemdbRepoUrl } from "../shared";

// The software page of HumemDB, a placeholder: nothing can be installed yet. It fills in with the first release that can
// be installed (what it is, install, an example, status), as tiervec-software.ts does. The research is on humemdb.ts.
export const humemdbSoftware: Project = {
  slug: "humemdb-software",
  title: "HumemDB",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Code and research.",
    sections: [
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Nothing to install yet.",
        body: [
          "HumemDB is meant to run Cypher graph queries over an application's own SQLite tables. It has no code yet, so there is nothing to install. This page fills in with the first release that can be installed.",
          "Until then, the question, the plan, and the findings are on the [HumemDB research page](/research/humemdb), and the work happens in the [repository](https://github.com/humemai/humemdb).",
        ],
      },
    ],
  },
  summary:
    "Cypher graph queries over an application's own SQLite tables, for agent memory. Nothing can be installed yet: this page fills in with the first release.",
  image: {
    src: "/images/projects/project-humemdb-software.png",
    alt: "Illustration of a rounded frame holding a row of three squares and a small rose triangle graph above them, standing for graph queries over an application's own tables.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "HumemDB research page", href: "/research/humemdb" },
  ],
};
