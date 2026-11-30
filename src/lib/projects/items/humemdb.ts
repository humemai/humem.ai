import type { Project } from "../types";
import { humemdbBlob, humemdbRepoUrl } from "../shared";

// The research page of HumemDB: the question, the plan decided so far, and the findings of the research notes in
// humemai/humemdb. Nothing is built, so the software page (humemdb-software.ts) is a placeholder until the first release
// that can be installed. Every figure here comes from docs/README.md or a note under docs/research/ in that repository.
const note = (name: string) => humemdbBlob(`docs/research/${name}`);

export const humemdb: Project = {
  slug: "humemdb",
  title: "HumemDB",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Code and notes.",
    sections: [
      {
        id: "question",
        navLabel: "Question",
        eyebrow: "Question",
        title: "Graph queries over the tables an application already has.",
        body: [
          "Many applications, agents among them, keep their data in SQLite, a database that lives in one file inside the application. Part of that data is a graph: people, sessions, facts, and the links between them. Cypher is the common language for graph questions, such as who knows whom through two steps.",
          "HumemDB asks whether Cypher can run over the application's own SQLite tables, on the application's own connection and inside its transaction, next to keyword and vector search that see the same data. A write and a graph query would then agree, with no copy of the data in a second system.",
          "This is research. HumemDB has no code yet, and new evidence can change every decision below.",
        ],
      },
      {
        id: "plan",
        navLabel: "Plan",
        eyebrow: "Plan",
        title: "The plan decided so far.",
        body: [
          "SQLite stays the source of truth. The application's own tables become a graph through a declared mapping. HumemDB proposes the mapping from the tables and their keys, a written mapping can override the proposal, and the mapping is kept in a table inside the same SQLite file. A table that only links two others becomes a relationship.",
          "The language is standard openCypher, with no extensions of its own, and Neo4j's answers are the reference for what a query should return. Keyword and vector search come in as procedures that use Neo4j's names for the same operations.",
          "The first thing to build is `humemdb-cypher`, a narrow Cypher library over the user's own SQLite tables, on the user's connection and in the user's transaction. The full database is held back.",
          "Writes, the database layer, and generic graph tables for names that the schema does not have wait until three schemas or users from outside the project want the Cypher path. When writes are built, they run on SQLite only.",
          "The first scope has keyword search with SQLite FTS5, tested together with vectors and a filter. It also has text search in Chinese, Japanese, and Korean: FTS5 `trigram`, with a `LIKE` fallback for words shorter than three characters, tested on real text.",
          "A bounded path query is capped at 6 steps by default. A statement that the library cannot run is refused, and the refusal names the fix: the table, mapping entry, or option that would make it work.",
          "These decisions date from 2026-11-30. Nothing is built, so new evidence can reverse any of them, and the choice of parser is still marked provisional.",
        ],
      },
      {
        id: "findings",
        navLabel: "Findings",
        eyebrow: "Findings",
        title: "What the research found.",
        body: [
          `**Others already offer most of it.** Several projects offer SQL, graph queries, and vectors in one embedded store, in whole or in part, and LadybugDB's SQLite extension has graph pattern matching over SQLite tables in its source and tests. One narrow gap is left: Cypher over the application's own tables, on its own connection and in its transaction. No user asking for it was found, which is weak evidence either way ([landscape](${note("landscape.md")})).`,
          `**Three ways to store a graph in one SQLite file.** They were tried with hand-written SQL on an agent memory. A mapping over the user's own tables keeps those tables, but in 13 of the 20 steps (10 writes and 3 reads) a person had to change the schema first. Generic node and edge tables needed nobody, but have no types. Typed tables that the graph creates refused 6 of 7 names that a model made up ([graph storage designs](${note("graph-storage-designs.md")})).`,
          `**Existing tools, run side by side.** Existing tools were installed and run on the same agent memory statements, with Neo4j as the reference. Every one of them answered some cases differently from Neo4j without an error: on 46 awkward cases, cypher-to-sql differed in 1, GraphQLite in 4, and LadybugDB over typed tables in 14. None of them runs Cypher over the application's own tables inside the application's transaction. Each figure holds for the version that ran ([engines A/B](${note("graph-engines-ab.md")})).`,
          `**What agents send.** A corpus holds 468 Cypher statements: 417 that 9 agent memory and RAG frameworks send to Neo4j at pinned releases, 10 from prompts and tutorials, and 41 written the way a coding agent would. The first version runs 131 of the 417 framework statements as they are sent. 143 of the 417 contain a write, so until writes are built those frameworks can read through it but not store ([agent Cypher corpus](${note("experiments/agent-cypher/README.md")})).`,
          `**What people want from a multi-model database.** They ask for pieces, not for "multi-model": one file and no server, keyword and vector search together with filters, JSON next to tables, and text search that works in their language. Time series and geospatial data are rare in agent memory: in 11 agent memory projects, 24 of 13,942 issues mention time series and 6 mention geospatial topics. SQLite already has most of the pieces ([multi-model demand](${note("multi-model-demand.md")})).`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Nothing is built yet.",
        body: [
          "HumemDB and its Cypher part, `humemdb-cypher`, have no code yet. The plan is to write both in Rust, in one repository.",
          `A check of how far the sources behind the newest notes can be trusted is done ([the credibility check](${note("credibility.md")})). Much of what the notes lean on is young or small, often a project with one main author or under a year old. The notes are strongest where they measured on SQLite, DuckDB, and PostgreSQL themselves.`,
          "The software page has no install step yet. It fills in with the first release that can be installed.",
        ],
      },
    ],
  },
  summary:
    "A study of Cypher graph queries over an application's own SQLite tables, inside its own transaction, beside keyword and vector search. Nothing is built yet.",
  image: {
    src: "/images/projects/project-humemdb.png",
    alt: "Illustration of a grid of squares joined by one line to a small diamond-shaped graph with one rose node, standing for graph queries over a table.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "State of the research", href: humemdbBlob("docs/README.md") },
    { label: "HumemDB software page", href: "/software/humemdb" },
  ],
};
