import results from "../../../data/streaming-vector-bench.json";
import type { Project, ProjectEditorialBodyBlock } from "../types";

// The research page of streaming-vector-bench. The findings and the result tables are generated from the benchmark's README by
// scripts/streaming-vector-bench-tables.mjs; the text follows its README.md and docs/ (method, fairness, related-work,
// limits, machine). The references were checked against their arXiv, DOI, or repository pages on 2026-12-26.
const repo = "https://github.com/humemai/streaming-vector-bench";

const docs = `${repo}/blob/main/docs`;
const doi = "https://doi.org/10.5281/zenodo.25678801";

// The names in the benchmark's tables, as each project writes its own name, and its home.
const libraries: Record<string, [name: string, href: string]> = {
  diskann3: ["DiskANN3", "https://github.com/microsoft/DiskANN"],
  faiss: ["FAISS", "https://github.com/facebookresearch/faiss"],
  hnswlib: ["hnswlib", "https://github.com/nmslib/hnswlib"],
  jvector: ["JVector", "https://github.com/datastax/jvector"],
  lance: ["Lance", "https://github.com/lance-format/lance"],
  lucene: ["Lucene", "https://lucene.apache.org/"],
  ngt: ["NGT", "https://github.com/NGT-labs/NGT"],
  qdrant: ["Qdrant Edge", "https://qdrant.tech/documentation/edge/"],
  rabitq: ["RaBitQ-Library", "https://github.com/VectorDB-NTU/RaBitQ-Library"],
  scann: ["ScaNN", "https://github.com/google-research/google-research/tree/master/scann"],
  svs: ["SVS", "https://github.com/intel/ScalableVectorSearch"],
  usearch: ["USearch", "https://github.com/unum-cloud/usearch"],
  vsag: ["VSAG", "https://github.com/antgroup/vsag"],
  zvec: ["zvec", "https://github.com/alibaba/zvec"],
  "faiss-flat (reference)": ["FAISS scan (reference)", "https://github.com/facebookresearch/faiss"],
};

/** The text with the first mention of every library as a link. */
function withLibraryLinks(text: string) {
  return Object.values(libraries).reduce(
    (out, [name, href]) => out.replace(new RegExp(`(?<![\\w[-])${name}(?![\\w-])`), `[${name}](${href})`),
    text,
  );
}

// The columns of the generated table that the page shows, with shorter titles. The full tables have the rest.
const shown: [name: string, title: string, second?: string][] = [
  ["library", "Library"],
  ["vector form", "Vector form"],
  ["write-heavy: lowest recall@10", "Write-heavy: lowest recall"],
  ["sliding window: lowest recall@10", "Sliding window: lowest recall"],
  ["write-heavy: search p99 with waits (ms)", "Write-heavy: search p99 (ms)"],
  ["sliding window: search p99 with waits (ms)", "Sliding window: search p99 (ms)"],
  ["write-heavy: peak memory (MiB)", "Write-heavy: memory, peak / end (MiB)", "write-heavy: end memory (MiB)"],
  ["sliding window: peak memory (MiB)", "Sliding window: memory, peak / end (MiB)", "sliding window: end memory (MiB)"],
  ["load time (s)", "Initial build (s)"],
];

function column(size: keyof typeof results.sizes, name: string) {
  const index = results.sizes[size].columns.indexOf(name);
  if (index < 0) throw new Error(`streaming-vector-bench: the ${size} table has no column "${name}"`);
  return index;
}

function competitors(size: keyof typeof results.sizes) {
  return results.sizes[size].rows.filter((row) => !row[column(size, "library")].includes("(reference)"));
}

// The generator checks the notes against every run. Only "none" means both tests finished every time.
function qualified(size: keyof typeof results.sizes) {
  return competitors(size).filter((row) => row[column(size, "notes")] === "none");
}

function stopped(size: keyof typeof results.sizes) {
  const groups = new Map<string, string[]>();
  for (const row of competitors(size)) {
    const notes = row[column(size, "notes")];
    if (notes === "none") continue;
    const tests = notes.split("; ").map((note) => note.split(":")[0]);
    const key =
      tests.length === 2 ? "both tests" : tests[0] === "write-heavy" ? "the write-heavy test" : "the sliding window";
    const name = libraries[row[column(size, "library")]][0];
    groups.set(key, [...(groups.get(key) ?? []), name]);
  }
  const list = new Intl.ListFormat("en", { type: "conjunction" });
  return Array.from(
    groups,
    ([test, names]) => `${list.format(names.sort())} stopped early in at least one run of ${test}.`,
  ).join(" ");
}

const figure = (text: string) => Number(text.replaceAll(",", ""));

/** The best figure of a column, or null for a column without one. The columns with a unit are times and memory. */
function best(size: keyof typeof results.sizes, name: string) {
  const pick = name.includes("recall") ? Math.max : name.includes("(") ? Math.min : null;
  if (!pick) return null;
  const values = qualified(size)
    .map((row) => figure(row[column(size, name)]))
    .filter((value) => !Number.isNaN(value)); // "no result"
  if (!values.length) return null;
  return pick(...values);
}

function table(size: keyof typeof results.sizes, caption: string): ProjectEditorialBodyBlock {
  const format = (name: string) => {
    const index = column(size, name);
    const top = best(size, name);
    return (row: string[]) => {
      const text = row[index];
      if (name === "library") {
        if (!libraries[text]) throw new Error(`streaming-vector-bench: no name for "${text}"`);
        const [label, href] = libraries[text];
        return `[${label}](${href})`;
      }
      return figure(text) === top ? `**${text}**` : text;
    };
  };
  const cells = shown.map(([name, , second]) => {
    const first = format(name);
    const last = second && format(second);
    return (row: string[]) => (last ? `${first(row)}\u00a0/\u00a0${last(row)}` : first(row));
  });
  return {
    type: "paperTable",
    caption: `${caption} ${qualified(size).length} of ${competitors(size).length} libraries finished every run of both tests.`,
    columns: shown.map(([, title]) => title),
    rows: qualified(size).map((row) => cells.map((cell) => cell(row))),
  };
}

const libraryCount = competitors("100k").length;

export const streamingVectorBench: Project = {
  slug: "streaming-vector-bench",
  title: "Streaming Vector Bench",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Code, full tables, and method.",
    sections: [
      {
        id: "question",
        navLabel: "Question",
        eyebrow: "Question",
        title: "Which library can you install and keep using while your data changes?",
        body: [
          "A vector search library finds the stored vectors closest to a query. Many applications never stop changing what they store: they add, update, and delete. Which library can you install and keep using then, because it stays fast, small, and accurate?",
          `We test ${libraryCount} published libraries. For comparison, FAISS also scans every stored vector using 8-bit codes. It needs no graph, but rounding can change which neighbors it finds.`,
        ],
      },
      {
        id: "different",
        navLabel: "Difference",
        eyebrow: "Difference",
        title: "What is different here.",
        body: [
          "A search on a fixed index measures how quickly a library finds neighbors. When the data changes, a search can also wait for earlier writes. We measure both times alongside recall and memory.",
          {
            type: "paperTable",
            caption: "Which operations does each benchmark include?",
            columns: ["Benchmark", "Adds", "Deletes", "Updates of a stored row", "What is compared"],
            rows: [
              ["[ann-benchmarks](https://github.com/erikbern/ann-benchmarks)", "❌", "❌", "❌", "Many libraries"],
              [
                "[VectorDBBench](https://github.com/zilliztech/VectorDBBench), streaming case",
                "✅",
                "❌",
                "❌",
                "Mostly databases and services",
              ],
              ["[CANDY](https://arxiv.org/abs/2406.19651)", "✅", "❌", "❌", "Algorithms in one framework"],
              [
                "[Big ANN 2023](https://arxiv.org/abs/2409.17424), streaming track",
                "✅",
                "✅",
                "❌",
                "A DiskANN baseline and four entries",
              ],
              [
                "[CANDOR-Bench](https://doi.org/10.1145/3786630)",
                "✅",
                "✅",
                "❌",
                "19 algorithms, most of them research code",
              ],
              [`[This benchmark](${repo})`, "✅", "✅", "✅", `${libraryCount} published libraries`],
            ],
            wrapLast: true,
          },
          "- **Updates.** A stored row gets a new vector under the same id, as when a text is edited. Many libraries have no call for it and must remove the row and add it again.\n- **Libraries as you install them.** Published libraries with their own default build settings, all brought to the same recall target.\n- **Memory beside speed.** The tables show peak and end memory alongside build time, recall, and search time.\n- **Completion.** At each size, a library must finish every run of both tests to appear in the table.",
          "The [synthetic proportional workload in Pinecone VSB](https://github.com/pinecone-io/VSB/blob/fcfd006be46a05a3d526f291cc04f933fba82a10/vsb/workloads/synthetic_workload/synthetic_workload.py#L879-L933) also updates records under the same id. In that mode it skips recall.",
        ],
      },
      {
        id: "results",
        navLabel: "Results",
        eyebrow: "Results",
        title: "The fastest search call can come with the longest wait.",
        body: [
          "All libraries receive the same 32-bit vectors and queries. Recall@10 is the fraction of the ten true nearest neighbors a search finds, measured against those originals. We choose the lowest search effort that reaches 0.97 on separate queries after the initial build. **Lowest recall** is the worst checkpoint reached in each run, including the initial check.",
          `**Vector form** describes the search index. It stays the same across runs for each library. Some libraries also keep the originals. Where available, we try 8-bit storage first and use a wider format if the library cannot reach the target. [See the formats and why they differ](${docs}/libraries.md).`,
          "**Initial build** measures how long it takes to ingest the starting vectors from RAM and make them searchable in the write-heavy test. It excludes library startup, separately timed disk flushes, and search tuning. Later rebuilds count toward the stream. **Search p99** in the size tables includes time in the queue. For each search we start the clock when it is due. Within the reported time, 99% of searches finish.",
          "**Memory (peak / end)** shows the highest memory use we recorded and how much remained resident with the index still open. At the end of the stream, we ask the C allocator to return unused memory before taking the second reading. Both figures subtract the test driver’s baseline. They include runtime overhead. For Lucene and JVector, this includes resident Java heap pages, even if they hold no live objects. The C allocator cannot release those pages.",
          `We fix the rate at 300 operations per second to compare how well libraries keep up under the same load. A single rate cannot tell us their maximum throughput. A run stops if a scheduled operation finishes more than 30 seconds late, including time spent waiting. The sliding window’s burst of deletes runs without a schedule, outside this cutoff. At each size, we show medians only for libraries that **finished every run of both tests**. Each test has three runs or five under the [repeat rule](${docs}/method.md#repeats). **Bold** marks the best median in each column of the two size tables. We compare peak and end memory separately. The separate FAISS scan is a reference. It stopped early in the smaller sliding window and in both larger tests.`,
          `The [full tables](${docs}/results.md) include measurements up to each stop. Find the [individual runs](${repo}/tree/main/results) in [release 26.12.0](${repo}/releases/tag/26.12.0) ([DOI](${doi})).`,
          withLibraryLinks(results.findings),
          `At one million vectors, ${qualified("1m").length} libraries finished every run of both tests. In the sliding window, **RaBitQ-Library** had the lowest p99 among them before writes and during search calls. It had the highest p99 when measured from the scheduled time.`,
          {
            type: "paperTable",
            caption: "Sliding window with one million vectors. Median search p99 across runs, in milliseconds.",
            columns: ["Library", "Before writes", "Search call", "From scheduled time"],
            rows: results.latency.map(([library, ...times]) => [libraries[library][0], ...times]),
          },
          "Before writes, we time back-to-back searches just after calibration. During the stream, the call starts when the driver invokes the library. The last column starts when the search is due and includes time in the queue. One thread sends operations in order, so a slow write can delay later searches. The RaBitQ-Library adapter can also rebuild the index alongside searches, sharing CPU time. These timings alone cannot tell us how much of the delay comes from rebuilding.",
          table("100k", "100,000 vectors."),
          withLibraryLinks(stopped("100k")),
          table("1m", "1,000,000 vectors."),
          withLibraryLinks(stopped("1m")),
        ],
      },
      {
        id: "tests",
        navLabel: "Tests",
        eyebrow: "Tests",
        title: "Two tests, one stream for every library.",
        body: [
          "**Write-heavy:** mostly adds, updates, and deletes, with a few searches between them; it runs on performance cores.",
          "**Sliding window:** a collection of constant size whose oldest rows give way to new ones, with some updates and one burst of deletes halfway; it runs on the slower efficiency cores.",
          "An update gives a stored row a new vector under the same id. In the write-heavy test it is the vector of another text. In the sliding window it is the old vector moved 10 to 30% of the way toward the vector of another text, as after an edit.",
          "So compare libraries within a test, not the times of one test with those of the other.",
          "Both tests use synthetic streams at 300 operations per second. We generate the operations from a seed, without production logs. We measure cosine distance on 768-dimensional [Cohere embeddings](https://docs.cohere.com/docs/embeddings) of Wikipedia text from [Big ANN Benchmarks](https://github.com/harsha-simhadri/big-ann-benchmarks). The smaller sliding window starts and ends with 100,000 vectors. Over 810,000 operations (about 45 minutes at that pace), it adds 306,774 vectors and deletes just as many. Some new rows therefore leave the window too. At 1,000,000 vectors the window replaces a little more than half the collection, so it says less about very long use there.",
        ],
      },
      {
        id: "fairness",
        navLabel: "Fairness",
        eyebrow: "Fairness",
        title: "What is equal, what is not, and the machine.",
        body: [
          "Within a test, every library gets the same rows, the same stream, the same pace, the same kind of core, 2 CPUs, 2 threads, and the same memory limit. Each is built with its own [default settings](https://github.com/humemai/streaming-vector-bench/blob/main/kit/settings.tsv). We add two runs if the first three disagree on a preset check, such as whether the stream finished or search p99 exceeded 100 ms.",
          "[Not everything is equal](https://github.com/humemai/streaming-vector-bench/blob/main/docs/fairness.md). RaBitQ-Library needs the original vectors for rebuilds, so we count them in its memory even though the driver holds them. We wrote the [adapters](https://github.com/humemai/streaming-vector-bench/tree/main/adapters) that call the libraries, and their authors might call them better. Where a library has no clean-up for deleted rows, the adapter rebuilds its index. Several runs share the machine at once.",
          "All runs are on [one machine](https://github.com/humemai/streaming-vector-bench/blob/main/docs/machine.md): an Intel Core Ultra 7 265 with 8 performance cores and 12 efficiency cores, 62 GiB of memory, a solid state disk, and Ubuntu 26.04.1 LTS.",
        ],
      },
      {
        id: "corrections",
        navLabel: "Corrections",
        eyebrow: "Corrections",
        title: "Found a mistake, or a better way to use a library?",
        body: [
          "We probably do not get the best out of every library: each is built with its default settings, and we wrote the adapters. If you know a library better, or maintain it, please [open an issue](https://github.com/humemai/streaming-vector-bench/issues) or a pull request. A link to the documentation of the library or a changed setting is enough. If the correction holds, we run that library again, update the tables, and say what changed.",
        ],
      },
      {
        id: "related",
        navLabel: "Related work",
        eyebrow: "Related work",
        title: "Others have measured vector search under change.",
        body: [
          "[ann-benchmarks](https://github.com/erikbern/ann-benchmarks) compares libraries on fixed data. The streaming cases in [VectorDBBench](https://github.com/zilliztech/VectorDBBench) and [CANDY](https://arxiv.org/abs/2406.19651) add vectors. Like CANDY, we separate time spent waiting for writes from time spent searching.",
          "[Big ANN](https://arxiv.org/abs/2409.17424), [CANDOR-Bench](https://doi.org/10.1145/3786630), [quiver](https://github.com/meryambn/quiver), and [VectorProof](https://github.com/gaurangp22/VectorProof) also test deletes. A [comparison at equal recall](https://arxiv.org/abs/2612.14076) keeps the data fixed.",
          "[FreshDiskANN](https://arxiv.org/abs/2105.09613) shows how deletes can hurt recall. [IP-DiskANN](https://arxiv.org/abs/2502.13826) repairs the graph at each delete. Other studies examine [unreachable rows](https://arxiv.org/abs/2407.07871) in [HNSW](https://arxiv.org/abs/1603.09320), [deletion strategies](https://arxiv.org/abs/2512.06200), and updates to [compressed](https://arxiv.org/abs/2402.02044), [disk](https://arxiv.org/abs/2410.14452), [cluster](https://arxiv.org/abs/2411.00970), and [concurrent](https://arxiv.org/abs/2507.19802) indexes.",
        ],
      },
      {
        id: "limits",
        navLabel: "Limits",
        eyebrow: "Limits",
        title: "What these tables cannot tell you.",
        body: [
          "- One machine and one data set (768 numbers per vector, [cosine distance](https://en.wikipedia.org/wiki/Cosine_similarity)). Other data can order the libraries differently.\n- The processor has AVX2 and no AVX-512. On one with AVX-512 the order can differ.\n- No tuning. A library with better settings for this work would do better than shown.\n- Default settings differ in how much they spend on the build, so initial build time and recall are not independent.\n- One process and one writer. Searching while other threads write is not measured.\n- The data is in memory before a run starts, so cold disks are not measured.\n- At 1,000,000 vectors the sliding window says less about very long use.\n- Runs share the machine, so small differences mean little.\n- The adapters, including the clean-up rules, are part of what is measured.",
        ],
      },
    ],
  },
  summary:
    "Which vector search library can you install and keep using while your data changes? We test adds, updates, and deletes, and report peak memory.",
  image: {
    src: "/images/projects/project-streaming-vector-bench.png",
    alt: "Illustration of a cluster of dots with one arrow coming in and one going out, standing for a set of vectors that keeps changing.",
  },
  problem:
    "Vector search libraries are often compared on an index that is built once and then only searched, while many applications keep adding, updating, and deleting.",
  solution:
    "Streaming Vector Bench runs vector search libraries through the same stream of adds, updates, deletes, and searches, and reports recall, search latency, and memory.",
  links: [
    { label: "View GitHub", href: repo },
    { label: "Full tables", href: `${docs}/results.md` },
    { label: "Method", href: `${docs}/method.md` },
    { label: "Release 26.12.0", href: `${repo}/releases/tag/26.12.0` },
  ],
};
