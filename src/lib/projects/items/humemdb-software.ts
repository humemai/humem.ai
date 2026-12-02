import type { Project } from "../types";
import { humemdbDocsUrl, humemdbRepoUrl } from "../shared";

// The software page of HumemDB, a placeholder until the first release: there is no package yet, and the documentation says
// how to build it from source. It fills in with the first release that can be installed (what it is, install, an example,
// status), as tiervec-software.ts does. The research is on humemdb.ts.
export const humemdbSoftware: Project = {
  slug: "humemdb-software",
  title: "HumemDB",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Docs, code, and research.",
    sections: [
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Not released yet.",
        body: [
          "HumemDB is an embedded database for agent memory. One file, two languages (SQL and Cypher), and two engines: SQLite runs transactions, DuckDB runs analytics, and HumemDB routes each query to the right one. Keyword and vector search are built in.",
          "There is no release and no package yet. A Rust crate and a Python binding can be built from source, and they run SQL, Cypher reads and writes over mapped tables, and keyword and vector search over one SQLite file, in shared transactions. DuckDB is not built. The documentation says what works and what is refused. This page fills in with the first release that can be installed.",
          "Until then, the question, the plan, and the findings are on the [HumemDB research page](/research/humemdb), and the work happens in the [repository](https://github.com/humemai/humemdb).",
        ],
      },
    ],
  },
  summary:
    "An embedded database for agent memory: one SQLite file with SQL and Cypher, and keyword and vector search built in. Not released: build it from source.",
  image: {
    src: "/images/projects/project-humemdb.png",
    alt: "Illustration of a grid of squares joined by one line to a small diamond-shaped graph with one rose node, standing for graph queries over a table.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "Docs", href: humemdbDocsUrl },
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "HumemDB research page", href: "/research/humemdb" },
  ],
};
