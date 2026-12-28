import type { Project } from "../types";
import { humemdbBlob, humemdbDocsUrl, humemdbRepoUrl } from "../shared";

// The research page of HumemDB: the question, what was decided, how the answers are checked, and the findings of the
// research notes in humemai/humemdb. The software page (humemdb-software.ts) says what the release does and how to install
// it. Every figure here comes from the tag 0.10.0 of that repository (docs/, the notes under docs/research/, the outcome
// lists of crates/humemdb-conformance/tests/, and the reports under bench/), and was checked against those files by
// script when it was written.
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
        title: "Can one small database hold an agent's memory?",
        body: [
          "An agent's memory is several kinds of data at once: facts in tables, links between people and things, text to search by its words, and embeddings to search by their meaning. Often each kind gets a database of its own, and the program has to keep them in step.",
          "[HumemDB](/software/humemdb) asks whether one embedded database can do it: one [SQLite](https://sqlite.org/) file, and two languages over the same tables, SQL and Cypher. The research tests each part of that. Can [Cypher](https://opencypher.org/), the common language for graph questions, become SQLite's SQL and still give the answers that [Neo4j](https://neo4j.com/) gives? Can [DuckDB](https://duckdb.org/) answer the heavy questions over the same data without ever changing an answer? Can a vector index live in the same file and follow every write?",
        ],
      },
      {
        id: "decisions",
        navLabel: "Decisions",
        eyebrow: "Decisions",
        title: "What we decided, and why.",
        body: [
          "**SQLite holds the truth.** Every write runs on SQLite, in one file, and everything else is made from it. HumemDB always uses the SQLite it ships. In a test, two copies of SQLite that opened one file in the same process lost commits that had been confirmed.",
          "**DuckDB reads a copy.** The copy is kept up to date from a log of changes, and DuckDB never opens the SQLite file itself. The user never picks an engine. A question goes to DuckDB only when HumemDB can show that the answer is SQLite's and when the time saved is larger than the wait for the copy. Everything else stays on SQLite.",
          "**Your tables are the graph.** Cypher runs over ordinary tables. HumemDB works out from the tables and their keys what is a node and what is a relationship, and a written mapping can say it differently. A statement that HumemDB cannot run is refused, and the message names what to change.",
          `**The vector index is our own.** SQLite's \`vec1\` extension compared every row at every search, and its trained index did not follow data that keeps changing. Since 0.8.0 the index is a graph in ordinary SQLite tables, built with Microsoft's [DiskANN](https://github.com/microsoft/DiskANN) crates. It is saved in the same transaction as the rows.`,
          `The [state of the research](${humemdbBlob("docs/README.md")}) lists every decision with its evidence. New evidence can reverse any of them, and some have been reversed.`,
        ],
      },
      {
        id: "checked",
        navLabel: "Checked",
        eyebrow: "Checked",
        title: "Are the answers right?",
        body: [
          "A wrong answer without an error is the worst thing a database can do, so this is what we check most. Neo4j's recorded answers on the same graphs are the reference, together with the [openCypher test suite](https://github.com/opencypher/openCypher/tree/main/tck).",
          {
            type: "paperTable",
            caption: "What HumemDB 0.10.0 does with each set of Cypher statements.",
            columns: ["Statements", "Right", "Refused, with the fix", "Wrong"],
            rows: [
              ["711 reads, searches, and schema commands, against Neo4j", "649", "62", "0"],
              ["426 writes, against Neo4j", "253", "173", "0"],
              ["1,467 scenarios of the openCypher suite", "913", "554", "0"],
            ],
          },
          `Right means the same answer as the reference, or the same error. The suite has 3,880 scenarios. 1,780 of them test the part of Cypher that HumemDB aims at, and 313 of those have a graph that tables cannot hold, which leaves the 1,467 ([the tests](${humemdbBlob("crates/humemdb-conformance/README.md")})).`,
          `**Agents can use it from the documentation alone.** Claude Sonnet 5.5 got only the documentation and the tables, and wrote statements for 198 memory tasks, three times over. All were right on the first try. Claude Haiku 5.5 got 94 or 95 of the 98 tasks in the second set. This was measured for 0.7.0, and most of the statements were SQL, so it says little about Cypher ([the run](${humemdbBlob("bench/agent-tasks/gate/2026-12-26-7909ff8f/README.md")})).`,
          `**Crashes.** The tests kill the process, model power cuts, make the disk fail, and damage files. With \`durability="strict"\` they found no lost commit that had been confirmed. The default is faster, and a power cut can then lose the newest commits, but never part of one. Real power loss on real hardware is not tested ([crash testing](${note("crash-testing.md")})).`,
        ],
      },
      {
        id: "findings",
        navLabel: "Findings",
        eyebrow: "Findings",
        title: "What the research found.",
        body: [
          `**DuckDB pays for heavy questions, not for lookups.** On a copy of the data, 22 analytical statements ran 37.7 times faster than on SQLite (geometric mean), and 8 lookups ran 51 times slower. All 30 answers were equal. That is why HumemDB picks an engine for each question ([DuckDB integration](${note("duckdb-integration.md")})).`,
          `**Choosing the engine works, at a price.** With a mix of agent memory questions over 1 and 10 million rows, the heavy reads took 0.10 to 0.29 of SQLite's time on tables and 0.04 to 0.13 on graphs, and no answer was wrong. At 1 million rows the program used 153 to 198 MiB of memory at its peak, against 70 to 74 MiB with SQLite alone. This is one run on one machine ([the run](${humemdbBlob("bench/route-scenario/results/2026-12-24/README.md")})).`,
          `**Cypher costs a little more than SQL written by hand.** At the last timed run, over 16 large questions, the SQL that HumemDB makes from Cypher took 1.13 times as long as SQL written by hand. Our own limit was 1.10, so this one is missed ([the overhead note](${note("cypher-overhead.md")})).`,
          `**What agents send.** We collected 468 Cypher statements, 417 of them from 9 agent memory and RAG frameworks. 143 of the 417 write something, so a database for agents that only reads Cypher is not enough ([agent Cypher corpus](${note("experiments/agent-cypher/README.md")})).`,
          `**Tools that do not say when they differ.** We ran existing tools on 46 awkward Cypher statements, with Neo4j as the reference. Each answered some of them differently without an error: [cypher-to-sql](https://www.npmjs.com/package/cypher-to-sql) 1, [GraphQLite](https://github.com/colliery-io/graphqlite) 4, and [LadybugDB](https://github.com/LadybugDB/ladybug) over typed tables 14. The figures hold for the versions that ran ([engines A/B](${note("graph-engines-ab.md")})).`,
          `**Others offer much of this too.** Several projects have SQL, graph queries, and vectors in one embedded store, in whole or in part. We found no user who asks for Cypher over their own SQLite tables, which is weak evidence either way ([landscape](${note("landscape.md")})).`,
          `**People ask for pieces, not for "multi-model".** They want one file and no server, keyword and vector search together with filters, JSON next to tables, and text search in their own language ([multi-model demand](${note("multi-model-demand.md")})).`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Released, and still early.",
        body: [
          "HumemDB is [on PyPI](https://pypi.org/project/humemdb/), and the latest release is 0.10.0. The API will still change. The [software page](/software/humemdb) says how to install it and what it does.",
          "Since 0.9.0 a small server lets several programs and agents share one file. In 0.10.0, Python programs can keep LangGraph checkpoints and memories, LangChain documents, or CrewAI memories in the same file as their tables. The work happens in the open, in the [issues](https://github.com/humemai/humemdb/issues) and [milestones](https://github.com/humemai/humemdb/milestones) of the repository.",
        ],
      },
    ],
  },
  summary:
    "A study of one embedded database for an agent's memory: can SQL, Cypher, keyword search, and vector search share one SQLite file and still give right answers?",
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
