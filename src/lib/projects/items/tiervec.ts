import type { Project } from "../types";
import { tiervecBlob, tiervecDocsUrl, tiervecRepoUrl, tiervecTree } from "../shared";

// The research page of tiervec: the question, the design, what was measured, and what is open. How to install and use
// it is on the software page (tiervec-software.ts). Every figure here comes from docs/EVIDENCE.md, docs/SCREEN-IDEAS.md
// and docs/CREDIBILITY-2026-11-30.md in humemai/tiervec, which print them from the result files under results/, or
// straight from a result file's analysis.txt (results/249/dbpedia-100k, results/249/synthetic-1m, results/12/below),
// checked against it by script when it was written.
const evidence = tiervecBlob("docs/EVIDENCE.md");
const screens = tiervecBlob("docs/SCREEN-IDEAS.md");
const screen = (anchor: string) => `${screens}#${anchor}`;

export const tiervec: Project = {
  slug: "tiervec",
  title: "tiervec",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Code and docs.",
    sections: [
      {
        id: "question",
        navLabel: "Question",
        eyebrow: "Question",
        title: "A vector index for a memory that keeps changing.",
        body: [
          "An AI agent that remembers stores what it learns as vectors: lists of numbers that put similar texts close together. To recall something, it looks for the stored vectors nearest to a question. A vector index is the structure that makes that search fast.",
          "Most vector indexes are built for large collections that change slowly, such as the documents behind a search engine. An agent's memory looks different. There are many small collections, one per user or task. Writes, deletes, and updates arrive in a steady stream. A search must see a write at once, because the agent may ask about what it has just stored.",
          "tiervec asks what a vector index for that workload should look like when it runs inside a database engine, in the same process. It is a Rust library with a C interface, and the first engines it is meant for are [HumemDB](/research/humemdb) and [ArcadeDB](/research/arcadedb), which will call the same Rust core. It is not wired into any engine yet. The measurements on this page were made with the Java implementation that tiervec had until 2026-12-17; Rust is now the only implementation, and the results are marked as Java-era until they are repeated on it.",
        ],
      },
      {
        id: "approach",
        navLabel: "Approach",
        eyebrow: "Approach",
        title: "An exact tail, sealed segments, and a plain scan for small collections.",
        body: [
          "New vectors go into a small buffer, the tail. A search scans the tail exactly, so the next search finds a write without waiting for an index to be built.",
          "When the tail is full, its vectors are sealed into a segment: a graph index (HNSW, the usual graph design for vector search) that never changes again. Segments are merged in the background and swapped in at once, so a search never waits for a merge.",
          "Below a size threshold no graph is built at all, and every search is an exact scan. For a small collection, a scan is exact and needs no graph to build or keep up. Each collection gets its own index.",
          "A delete or an update leaves a marker with a version, which also covers an id that the database reuses after a delete. The database stays the source of truth: the index can rebuild everything it holds from the database's rows, so transactions and recovery stay with the database.",
          `[The tier policy](${tiervecBlob("docs/TIER-POLICY.md")}) says which search algorithm and which vector codes each tier uses, which methods from research and other software could serve each one, and which studies would decide. It changes no default. Its reading of the evidence so far: under churn and at these sizes, the shape above holds, and the strongest candidate change is a compact code for sealed segments.`,
        ],
      },
      {
        id: "measured",
        navLabel: "Measured",
        eyebrow: "Measured",
        title: "Recall at 100,000 and about 1,000,000 vectors.",
        body: [
          "Recall@10 is the share of the true ten nearest vectors that a search returns. These runs measure recall only. Each setting was built once, on low-power or efficiency cores of a laptop, in runs that were not timed studies, so they say nothing about speed.",
          {
            type: "paperTable",
            caption:
              "Recall@10 at the default search setting (ef 100), one build each. The real set has 999,000 vectors in its large size.",
            columns: ["Data", "100,000 vectors", "About 1,000,000 vectors"],
            rows: [
              [
                "Real embeddings: DBpedia texts with OpenAI embeddings, cut to 768 dimensions, 1,000 queries",
                "0.9943",
                "0.9763",
              ],
              ["Generated clustered data, 768 dimensions", "1.0000", "0.5830"],
            ],
          },
          "On the real embeddings, recall fell by 0.0180 from the small size to the large one. The bar written before the runs allowed 0.03, so this run shows no drop with size. On the generated data, recall fell to 0.5830. A larger build there (`M` 32 and `efConstruction` 400) brought it back to 0.8385, and one rebuilt segment in place of the merges did not. On that data, that points at the build settings, not at the merges.",
          `The result files are in [results/106/real](${tiervecTree("results/106/real")}) and [results/106/synthetic](${tiervecTree("results/106/synthetic")}). The [evidence page](${evidence}) prints its tables from them, with the commit, the command, and what each study does not claim.`,
          `A second study asked whether a merge that inserts into the largest segment can replace a full rebuild. At 100,000 rows of the real set, with one search thread and 10 generations of writes, it missed the bound on search latency in both cells with deletes, so the rebuild stays the default ([results/16](${tiervecTree("results/16")})).`,
          `A third comparison counted the work of tiervec's merges against the compactor of JVector, which a branch of ArcadeDB uses, through ten merges with deletes and new rows ([results/249](${tiervecBlob("results/249/README.md")})). On real embeddings at 100,000 rows and on 1,000,000 generated rows, the merge that inserts into the largest segment did 2.00 to 79.34 times fewer distance computations than the compactor. At a narrow search beam (\`ef\` 10) on the 1,000,000 rows, the compactor lost 0.0183 to 0.0446 of recall over the merges and left 71 to 159 live rows that a walk from the graph's entry no longer reaches. Both tiervec merges stayed within the recall bar of 0.01 and left no such row. The insert merge has a weakness of its own: the rows that a search with their own vector misses grow over the merges. Three repairs of it (S29 to S31) did not close the gap, so the insert merge stays off by default ([#283](https://github.com/humemai/tiervec/issues/283) and [#318](https://github.com/humemai/tiervec/issues/318), both closed). The run counts work, one run per arm, and times nothing.`,
        ],
      },
      {
        id: "screens",
        navLabel: "Screens",
        eyebrow: "Screens",
        title: "Thirty-one ideas, each with a bar written before it ran.",
        body: [
          "Before an idea goes into the library, it runs on a screen: short runs on GitHub Actions over small collections, most of them generated, with writes, deletes, and updates mixed in, and three seeds each. A screen counts recall and work (distance computations and bytes held), not time. The bar of each idea is written down before its first run. An idea that fails stays on the list with its numbers, so it is not tried twice.",
          {
            type: "paperTable",
            caption: "Every idea on the screen so far. Passed and failed are against the bar written before the run.",
            columns: ["Idea", "What it tried", "Result"],
            // The cells take bold and plain text only (paperCell in editorial-sections.tsx), so the links to each result
            // are in the paragraph under the table.
            rows: [
              [
                "S1",
                "One graph updated in place, with the pruning setting alpha at 1.2",
                "failed: lower recall under churn",
              ],
              [
                "S2",
                "A merge that inserts into the largest segment instead of rebuilding",
                "failed: the recall bar was missed with one seed of three",
              ],
              ["S3", "Smaller memory chunks for a small graph", "passed; not merged"],
              ["S4", "alpha above 1 in two passes, as in DiskANN's code", "passed; in the library"],
              ["S5", "Repair of rows with few neighbours, after Lucene", "failed: no recall gain"],
              [
                "S6",
                "One graph kept through 15 turnovers of its rows, against a rebuild",
                "failed: thousands of rows became unreachable",
              ],
              ["S7", "A filtered walk that scores only allowed rows (ACORN, as in Lucene)", "failed"],
              ["S8", "The adaptive filtered walk of NaviX", "failed"],
              ["S9", "The long churn of S6 with the two-pass alpha of S4", "failed: rows became unreachable"],
              ["S10", "A search beam for each segment, sized by its rows", "failed: lower recall"],
              ["S11", "One shared beam over all segments, after Lucene", "failed: lower recall"],
              [
                "S12",
                "A spanning tree that keeps every row reachable",
                "failed: no row was lost, but the recall bar was missed",
              ],
              [
                "S13",
                "A plan for each filtered query, picked from two samples of the filter",
                "failed: the cost bar was missed",
              ],
              [
                "S14",
                "Compact codes in memory, full vectors left in the files on disk",
                "passed; the settings exist, not yet recommended",
              ],
              [
                "S15",
                "An exact scan when a filtered walk runs past its budget, as Lucene does",
                "passed; in the library",
              ],
              ["S16", "The filtered walks of S7 and S8 again, after S15", "failed: the recall bar was missed"],
              ["S17", "The long churn with alpha and the repair of S5 together", "failed: rows became unreachable"],
              [
                "S18",
                "Filtered searches across clusters over the long churn (a measurement)",
                "failed: far below the recall of a rebuild",
              ],
              [
                "S19",
                "Filtered search over a range of allowed shares on real embeddings (a measurement)",
                "met its recall bound; no change to the library",
              ],
              ["S20", "One bit per dimension, in the way of RaBitQ, with an exact rerank", "passed; no time measured"],
              ["S21", "As S20, with a rerank bounded by the error of the estimate", "passed; no time measured"],
              ["S22", "One extra random link per row, to keep clusters connected", "failed: the cost bar was missed"],
              [
                "S23",
                "The extra link of S22 on real embeddings, up to 100,000 rows",
                "passed: the graph without it also kept every row reachable; not merged",
              ],
              [
                "S24",
                "The arms of S2, S6, S9, and S17 again, on real embeddings up to 100,000 rows",
                "passed where it ran: every arm held its bars and no row became unreachable; S2 is not judged at 100,000 rows; not merged",
              ],
              [
                "S25",
                "An in-place delete after IP-DiskANN",
                "failed: the writes cost 1.510 to 2.214 times those of one graph updated in place (bound 1.25), and on generated data lost rows and filtered recall missed their bars",
              ],
              [
                "S26",
                "The size thresholds for a slow writer, with a seal by age",
                "found a bug ([#297](https://github.com/humemai/tiervec/issues/297)): the seal by age makes segments of about 5 rows; no better setting found",
              ],
              [
                "S27",
                "A seal by age that inserts the tail into the newest segment",
                "failed: on one generated data set a search computed 1.165 to 1.423 times the distances (bound 1.05)",
              ],
              [
                "S28",
                "S27 with a fold of the segments it fills into the largest",
                "failed: recall was 0.0199 to 0.0266 below the default on generated data",
              ],
              [
                "S29",
                "A repair of the deleted links of an insert merge that prunes each list",
                "failed: it lost more rows than the insert merge without it",
              ],
              [
                "S30",
                "A repair that keeps the length of each list",
                "failed: it lost more rows than the insert merge without it",
              ],
              [
                "S31",
                "A repair that replaces each deleted link by one row",
                "failed: it lost more rows than the insert merge without it",
              ],
            ],
          },
          `Each idea's source, bar, and numbers are in [the list of ideas](${screens}), which links the results of each one: for example [S4](${screen("s4-results")}) and [S15](${screen("s15-results")}), the two that changed the library.`,
          "Eight passed, S19 met its bound, S26 found a bug and no better setting, and twenty-one failed. Many of the failures (S1, S5, S6, S9, S12, S17, S18, S22, and S25) are about one graph that is updated in place through many writes. In the long runs on generated data (S6, S9, and S17), such a graph lost the links between clusters, until thousands of rows could no longer be reached. On real text embeddings ([S23](https://github.com/humemai/tiervec/issues/161#issuecomment-7269348454)), the same graph kept the recall of a rebuild, with no unreachable rows, up to 100,000 rows. S24 ran the arms of the earlier failures again on that real data, up to 100,000 rows, and each held its bars in every cell that finished. The earlier failures stay on the list, because that is a second data set and not a correction. The default tier never changes a graph after it is sealed: a merge rebuilds it from the live rows.",
          `A separate comparison asked whether one graph updated in place beats the segments ([the results](${screen("segments-against-one-graph-results")})). The challengers were tiervec's own graph, JVector, and Lucene, three seeds each, under a rule written before the runs. On the two collection shapes that the rule judges, none of them beat the segments: each either lost recall or did more work per write. This is a screen on generated data, with no timing.`,
          `A later run counted lost rows: live rows that a search with the row's own vector no longer finds ([the run](https://github.com/humemai/tiervec/issues/250#issuecomment-7268153147)). It used 10,000 generated rows of 768 dimensions through 15 turnovers, with three seeds and no timing. At its worst checkpoint, the default tier lost 4 to 7 of the 10,000 rows and the exact scan lost none. One graph updated in place lost 148 to 262, a new graph built at every checkpoint lost 36 to 59, and Lucene lost 92 to 216, while Lucene's mean recall stayed at 0.9847 to 0.9897. The mean recall can hide rows that an agent would lose.`,
          `The result files of every cited run are kept in the repository, with [an index](${tiervecBlob("results/screen/index.md")}), because GitHub deletes the files of a run after 90 days.`,
        ],
      },
      {
        id: "open",
        navLabel: "Open questions",
        eyebrow: "Open questions",
        title: "What is not known yet.",
        body: [
          `**How large is an agent's memory?** The design assumes that a memory per user holds hundreds to a few thousand vectors. That assumption rests on three benchmark datasets that their authors built or edited (Mem0's evaluation, LoCoMo, and LongMemEval). No source read so far measures a memory in real use. The exact path and one index per collection depend on it, so it is the first assumption to confirm ([the credibility check](${tiervecBlob("docs/CREDIBILITY-2026-11-30.md")})).`,
          `**Speed.** Timed studies exist only for narrow questions: the merge policy ([#4](https://github.com/humemai/tiervec/issues/4)), a seal beside a large merge ([#216](https://github.com/humemai/tiervec/issues/216)), the cost of a fixed order of the lane sums in the kernels ([#169](https://github.com/humemai/tiervec/issues/169)), and when a filtered search should scan first ([#12](https://github.com/humemai/tiervec/issues/12)). Their files are in [results/](${tiervecTree("results")}). The last one changed a default on the main branch: a filtered search whose sample says that the filter allows at most 2% of a segment's rows now scans the allowed rows exactly from the start (\`filterScanBelow\` 0.02). On one laptop, all 135 cells at shares up to 2% were faster by median time, and none of the 243 cells was slower or lost recall. No general speed claim is made, and nothing is measured at 10,000,000 vectors.`,
          "**Writers at scale.** Concurrent readers and writers are tested at small sizes only.",
          `**Is it the best index for agent memory?** That is not shown. [The agent-memory benchmark](${tiervecBlob("docs/AGENT-MEMORY-BENCHMARK.md")}) is built: it replays a stream of creates, updates, deletes, searches, filtered searches, and restarts, and counts recall, lost rows, and work. What it lacks are its timed parts, real embeddings, and a study of many collections.`,
          "**Inside an engine.** No database engine runs tiervec yet.",
        ],
      },
      {
        id: "papers",
        navLabel: "Papers",
        eyebrow: "Papers",
        title: "A software paper and a preprint, planned.",
        body: [
          "Two papers are planned. One is a short software paper for the Journal of Open Source Software (JOSS). The other is a systems and measurement paper, posted on arXiv when the JOSS paper is submitted. JOSS takes a submission only after the repository has been public for six months, so neither comes before that. Nothing is submitted yet.",
          "How to install and use the library is on the [tiervec software page](/software/tiervec).",
        ],
      },
    ],
  },
  summary:
    "A study of vector search for agent memory, where vectors change all the time. Every idea tried is listed with its bar and its result, failures included.",
  image: {
    src: "/images/projects/project-tiervec.png",
    alt: "Illustration of three solid blocks of falling height and a small open box holding a rose circle on one baseline, standing for sealed segments and a fresh vector that the next search finds.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "tiervec repository", href: tiervecRepoUrl },
    { label: "Docs", href: tiervecDocsUrl },
    { label: "tiervec software page", href: "/software/tiervec" },
  ],
};
