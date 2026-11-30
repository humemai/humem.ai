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
          "HumemDB is an embedded database for agent memory. One file, two languages (SQL and Cypher), and two engines: SQLite runs transactions, DuckDB runs analytics, and HumemDB routes each query to the right one. Keyword and vector search are built in.",
          "What exists today is its Cypher part, `humemdb-cypher`, which compiles Cypher reads to SQLite's SQL, with its tests against Neo4j. Neither is published. The database itself is not built yet, so there is nothing to install. Its first release will run everything on SQLite, with keyword and vector search, and DuckDB comes after. This page fills in with the first release that can be installed.",
          "Until then, the question, the plan, and the findings are on the [HumemDB research page](/research/humemdb), and the work happens in the [repository](https://github.com/humemai/humemdb).",
        ],
      },
    ],
  },
  summary:
    "An embedded database for agent memory: one SQLite file with SQL and Cypher, and keyword and vector search built in. Nothing can be installed yet.",
  image: {
    src: "/images/projects/project-humemdb.png",
    alt: "Illustration of a grid of squares joined by one line to a small diamond-shaped graph with one rose node, standing for graph queries over a table.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "HumemDB research page", href: "/research/humemdb" },
  ],
};
