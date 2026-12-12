import type { Project } from "../types";
import { humemdbBlob, humemdbDocsUrl, humemdbRepoUrl } from "../shared";

// The research page of HumemDB: the question, the plan decided so far, how the Cypher compiler's answers are checked, and
// the findings of the research notes in humemai/humemdb. There is no release, so the software page (humemdb-software.ts)
// is a placeholder until the first release that can be installed. Every figure here comes from README.md, docs/README.md,
// a note under docs/research/, or the tables of crates/humemdb-conformance/README.md in that repository, and was checked
// against those files by script when it was written.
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
        title: "One embedded database for an agent's memory.",
        body: [
          "HumemDB is an embedded database for agent memory. One file, two languages (SQL and Cypher), and two engines: SQLite runs transactions, DuckDB runs analytics, and HumemDB routes each query to the right one. Keyword and vector search are built in.",
          "That is the aim, and the research asks whether each part of it holds. Can Cypher, the common language for graph questions such as who knows whom through two steps, compile to SQLite's SQL, give the answers Neo4j gives, and run about as fast as SQL written by hand? Can DuckDB answer analytical queries over the same data without putting the file's transactions at risk, and can each query go to the right engine without the user choosing one?",
          "This is research. Nothing is released, and new evidence can change every decision below.",
        ],
      },
      {
        id: "plan",
        navLabel: "Plan",
        eyebrow: "Plan",
        title: "The plan decided so far.",
        body: [
          "HumemDB is a database of its own. It ships its own SQLite (3.54.1, with FTS5 for keyword search and `vec1` for vector search built in) and always uses it. An application opens a file through HumemDB and runs SQL and Cypher on HumemDB's connection, in the same transactions. There is no option to hand in a SQLite connection of the application's own.",
          "A HumemDB file is a normal SQLite file. An existing SQLite database can be opened with HumemDB and its tables queried with SQL and Cypher, and other programs can still read the file. Opening the same file in the same process with a second SQLite library, such as Python's `sqlite3`, is not supported: in a test, that lost acknowledged commits.",
          "Users write one SQL dialect, SQLite's, plus Cypher, and never choose an engine. Everyday reads and writes run on SQLite as written. A query sent to DuckDB is translated so that it keeps SQLite's meaning, and a query whose meaning cannot be kept runs on SQLite, slower but with the same answer.",
          "The first release runs everything on SQLite, with keyword and vector search. DuckDB, the routing between the two engines, and [tiervec](/research/tiervec) as a vector index come after it. DuckDB will read a copy kept up to date from a log of changes, and never the SQLite file itself.",
          "The Cypher part, `humemdb-cypher`, compiles standard openCypher, with no extensions of its own, to SQL over ordinary tables, and Neo4j's answers are the reference for what a query should return. The tables become a graph through a declared mapping that HumemDB proposes from the tables and their keys, and that a written mapping can override. Keyword and vector search come in as procedures that use Neo4j's names for the same operations.",
          "Text in Chinese, Japanese, and Korean is in the first release: FTS5 `trigram`, with a `LIKE` fallback for words shorter than three characters. The plan caps a bounded path query at 6 steps by default; the code does not enforce that cap yet. A statement that HumemDB cannot run is refused, and the refusal names the fix: the table, mapping entry, or option that would make it work.",
          "Cypher writes over mapped tables are part of the first release, decided on 2026-12-01. Generic graph tables for names that the schema does not have wait until three schemas or users from outside the project want the Cypher path. So do the DuckDB copy, the routing, and the durability classes.",
          "These decisions date from 2026-11-30. That day HumemDB also changed from a Cypher library on the application's own SQLite connection to a database of its own. Only part of the database is built, and new evidence can reverse any of these decisions.",
        ],
      },
      {
        id: "measured",
        navLabel: "Checked",
        eyebrow: "Checked",
        title: "The Cypher compiler's answers, checked.",
        body: [
          "`humemdb-cypher` compiles the reads of its first Cypher subset, and the writes over mapped tables, to SQLite's SQL. Three checks judge its answers.",
          {
            type: "paperTable",
            caption: "What the compiler does on each check.",
            columns: ["Check", "Result"],
            rows: [
              [
                "409 conformance cases, against the answers of Neo4j 2026.10.2 on the same graphs",
                "334 same answer, 24 same error, 51 refused with a named fix, 0 wrong",
              ],
              [
                "344 statements that write, against Neo4j's answers on the same graphs",
                "146 same answer, 29 same error, 169 refused with a named fix, 0 wrong",
              ],
              [
                "1,384 scenarios of the openCypher test suite (TCK) that tables can hold",
                "815 passed, 569 refused with a named fix, 0 failed",
              ],
            ],
          },
          `The conformance cases are agent memory statements that the first subset runs, the cases of the engines A/B below with more written by hand, search, and schema commands ([the tests](${humemdbBlob("crates/humemdb-conformance/README.md")})). The openCypher suite has 3,880 scenarios, and 1,689 of them test the first subset. Of those, 305 have a graph that a table per label set cannot hold, and the other 1,384 are judged against the suite's own expected results.`,
          `Speed against SQL written by hand for the same question is measured in the [overhead note](${note("cypher-overhead.md")}).`,
        ],
      },
      {
        id: "findings",
        navLabel: "Findings",
        eyebrow: "Findings",
        title: "What the research found.",
        body: [
          `**DuckDB for analytics, provisional.** On a copy of the data in DuckDB, 22 analytical statements (TPC-H queries, agent memory aggregates, and graph analytics) ran 37.7 times faster than on SQLite (geometric mean), and 8 lookups ran 51 times slower. All 30 answers were equal. DuckDB reading the SQLite file itself, from a separate process, was 8.8 times slower than the copy. A hint from the caller picked the right engine for 29 of the 30 statements. These figures are from GitHub's shared runners, and every recommendation of the note is provisional ([DuckDB integration](${note("duckdb-integration.md")})).`,
          `**What agents send.** A corpus holds 468 Cypher statements: 417 that 9 agent memory and RAG frameworks send to Neo4j at pinned releases, 10 from prompts and tutorials, and 41 written the way a coding agent would. Classified against the plan, the first version covers 131 of the 417 framework statements as they are sent. 143 of the 417 contain a write. The note was written before writes were built; over mapped tables they are built now (see Status) ([agent Cypher corpus](${note("experiments/agent-cypher/README.md")})).`,
          `**Others already offer most of it.** Several projects offer SQL, graph queries, and vectors in one embedded store, in whole or in part, and LadybugDB's SQLite extension has graph pattern matching over SQLite tables in its source and tests. No user asking for Cypher over their own SQLite tables was found, which is weak evidence either way ([landscape](${note("landscape.md")})).`,
          `**Three ways to store a graph in one SQLite file.** They were tried with hand-written SQL on an agent memory. A mapping over the user's own tables keeps those tables, but in 13 of the 20 steps (10 writes and 3 reads) a person had to change the schema first. Generic node and edge tables needed nobody, but have no types. Typed tables that the graph creates refused 6 of 7 names that a model made up ([graph storage designs](${note("graph-storage-designs.md")})).`,
          `**Existing tools, run side by side.** Existing tools were installed and run on the same agent memory statements, with Neo4j as the reference. Every one of them answered some cases differently from Neo4j without an error: on 46 awkward cases, cypher-to-sql differed in 1, GraphQLite in 4, and LadybugDB over typed tables in 14. Each figure holds for the version that ran ([engines A/B](${note("graph-engines-ab.md")})).`,
          `**What people want from a multi-model database.** They ask for pieces, not for "multi-model": one file and no server, keyword and vector search together with filters, JSON next to tables, and text search that works in their language. Time series and geospatial data are rare in agent memory: in 11 agent memory projects, 24 of 13,942 issues mention time series and 6 mention geospatial topics. SQLite already has most of the pieces ([multi-model demand](${note("multi-model-demand.md")})).`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Built in part, and not released.",
        body: [
          "`humemdb-cypher` compiles the reads of the first subset, and the checks above run on its changes. The database runs SQL, those Cypher reads, and keyword and vector search over one SQLite file in shared transactions, from Rust and through a Python binding. It also compiles the writes `CREATE`, `MERGE` of a node or a relationship, `SET`, `REMOVE`, `DELETE`, and `DETACH DELETE` over mapped tables, and refuses every other write with its fix. DuckDB and the routing between the two engines are not built. All of it is written in Rust, in one repository.",
          `A check of how far the sources behind the newest notes can be trusted is done ([the credibility check](${note("credibility.md")})). Much of what the notes lean on is young or small, often a project with one main author or under a year old. The notes are strongest where they measured on SQLite, DuckDB, and PostgreSQL themselves.`,
          "There is no release and no package yet. The release bar is at least 80 percent of 100 agent memory tasks right on the first try through the installed Python package, no known silent wrong answer, and a clean install. The documentation says how to build HumemDB from source, what works, and what is refused.",
        ],
      },
    ],
  },
  summary:
    "A study of an embedded database for agent memory: one SQLite file with SQL and Cypher, keyword and vector search, and DuckDB for analytics later.",
  image: {
    src: "/images/projects/project-humemdb.png",
    alt: "Illustration of a grid of squares joined by one line to a small diamond-shaped graph with one rose node, standing for graph queries over a table.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "Docs", href: humemdbDocsUrl },
    { label: "Read research notes", href: humemdbBlob("docs/README.md") },
    { label: "HumemDB software page", href: "/software/humemdb" },
  ],
};
