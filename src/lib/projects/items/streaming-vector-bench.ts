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
  "faiss-flat (reference)": ["Exact scan (reference)", "https://github.com/facebookresearch/faiss"],
};

/** The text with the first mention of every library as a link. */
function withLibraryLinks(text: string) {
  return Object.values(libraries).reduce(
    (out, [name, href]) => out.replace(new RegExp(`(?<![\\w[-])${name}(?![\\w-])`), `[${name}](${href})`),
    text,
  );
}

// The columns of the generated table that the page shows, with shorter titles. The full tables have the rest.
const shown = [
  ["library", "Library"],
  ["vector form", "Vector form"],
  ["write-heavy: lowest recall@10", "Write-heavy: lowest recall"],
  ["sliding window: lowest recall@10", "Sliding window: lowest recall"],
  ["write-heavy: search p99 with waits (ms)", "Write-heavy: search p99 (ms)"],
  ["sliding window: search p99 with waits (ms)", "Sliding window: search p99 (ms)"],
  ["write-heavy: peak memory (MiB)", "Write-heavy: peak memory (MiB)"],
  ["sliding window: peak memory (MiB)", "Sliding window: peak memory (MiB)"],
  ["load time (s)", "Load time (s)"],
  ["runs", "Runs"],
  ["notes", "Notes"],
];

function column(size: keyof typeof results.sizes, name: string) {
  const index = results.sizes[size].columns.indexOf(name);
  if (index < 0) throw new Error(`streaming-vector-bench: the ${size} table has no column "${name}"`);
  return index;
}

/** Whether a row can have the best figure of a column: not the reference, and it finished every run of the column's test. */
function competes(size: keyof typeof results.sizes, name: string, row: string[]) {
  const test = name.split(":")[0];
  if (row[column(size, "library")].includes("(reference)")) return false;
  return !row[column(size, "notes")].split("; ").some((note) => note.startsWith(`${test}:`));
}

const figure = (text: string) => Number(text.replaceAll(",", ""));

/** The best figure of a column, or null for a column without one. The columns with a unit are times and memory. */
function best(size: keyof typeof results.sizes, name: string) {
  const pick = name.includes("recall") ? Math.max : name.includes("(") ? Math.min : null;
  if (!pick) return null;
  const values = results.sizes[size].rows
    .filter((row) => competes(size, name, row))
    .map((row) => figure(row[column(size, name)]))
    .filter((value) => !Number.isNaN(value)); // "no result"
  if (!values.length) return null;
  return pick(...values);
}

function table(size: keyof typeof results.sizes, caption: string): ProjectEditorialBodyBlock {
  const indexes = shown.map(([name]) => column(size, name));
  const bests = shown.map(([name]) => best(size, name));
  const cell = (row: string[], i: number) => {
    const text = row[indexes[i]];
    if (shown[i][0] === "library") {
      if (!libraries[text]) throw new Error(`streaming-vector-bench: no name for "${text}"`);
      return libraries[text][0];
    }
    return figure(text) === bests[i] && competes(size, shown[i][0], row) ? `**${text}**` : text;
  };
  return {
    type: "paperTable",
    caption,
    columns: shown.map(([, title]) => title),
    rows: results.sizes[size].rows.map((row) => indexes.map((_, i) => cell(row, i))),
    wrapLast: true,
  };
}

const competitors = results.sizes["100k"].rows.filter((row) => !row[column("100k", "library")].includes("(reference)"));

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
          `We test ${competitors.length} published libraries. An exact scan, which compares the query with every stored vector, is the reference line in the results.`,
        ],
      },
      {
        id: "different",
        navLabel: "Difference",
        eyebrow: "Difference",
        title: "What is different here.",
        body: [
          "Most well-known benchmarks build an index once and then only search it. Some change the vectors while they search, and this benchmark builds on them. It asks a practical question: which library can you install today and keep using while your data changes?",
          {
            type: "paperTable",
            caption: "What each benchmark changes, and what it compares. The full references are under Related work.",
            columns: ["Benchmark", "Adds", "Deletes", "Updates of a stored row", "What is compared"],
            rows: [
              ["[ann-benchmarks](https://github.com/erikbern/ann-benchmarks)", "no", "no", "no", "Many libraries"],
              [
                "[VectorDBBench](https://github.com/zilliztech/VectorDBBench), streaming case",
                "yes",
                "no",
                "no",
                "Mostly databases and services",
              ],
              ["[CANDY](https://arxiv.org/abs/2406.19651)", "yes", "no", "no", "Algorithms in one framework"],
              [
                "[Big ANN 2023](https://arxiv.org/abs/2409.17424), streaming track",
                "yes",
                "yes",
                "no",
                "A DiskANN baseline and four entries",
              ],
              [
                "[CANDOR-Bench](https://doi.org/10.1145/3786630)",
                "yes",
                "yes",
                "no",
                "19 algorithms, most of them research code",
              ],
              [`[This benchmark](${repo})`, "yes", "yes", "yes", `${competitors.length} published libraries`],
            ],
            wrapLast: true,
          },
          "- **Updates.** A stored row gets a new vector under the same id, as when a text is edited. Many libraries have no call for it and must remove the row and add it again.\n- **Libraries as you install them.** Published libraries with their own default build settings, all brought to the same recall target.\n- **Memory beside speed.** Every library's peak memory and load time stand in the same table as its recall and search time.\n- **Figures, not a verdict.** The tables give what was measured, also when a library falls behind. You decide what is good enough for your use.",
          "We found no other study that runs this many published libraries through the same adds, updates, and deletes, and also reports memory. Others go further in size (up to a billion vectors) and in the number of data sets.",
        ],
      },
      {
        id: "results",
        navLabel: "Results",
        eyebrow: "Results",
        title: "One table for each size, with both tests side by side.",
        body: [
          "After loading, each library gets the lowest search effort that reaches a recall@10 of 0.97 (recall@10 is the share of the true 10 nearest vectors that a search returns). That effort then stays the same, and the tables show what came out while the vectors changed. **Lowest recall** is the worst checkpoint. **Search p99** is the time that 99% of the searches stay within, including the wait behind a write or a clean-up. **Vector form** is how many bits a library stores for each number: every library starts with 8 and takes more only when it cannot reach 0.97. [How each library is used](https://github.com/humemai/streaming-vector-bench/blob/main/docs/libraries.md) has the details.",
          "Read recall first: a library that lost recall did less work for each search, so its times do not compare with the others. A run stops early when a library falls more than 30 seconds behind, and the notes say so. Each figure is the median of the runs with a result, and the Runs column gives their number for write-heavy plus sliding window. Read small differences as equal.",
          `**Bold** is the best figure of a column among the libraries that finished that test in every run; the exact scan is only a reference. The [full tables](${docs}/results.md) have every measure with its lowest and highest run, and the [result files](${repo}/tree/main/results) of all runs are there too. These figures are those of [release 26.12.0](${repo}/releases/tag/26.12.0) ([DOI](${doi})).`,
          withLibraryLinks(results.findings),
          table("100k", "100,000 vectors."),
          table("1m", "1,000,000 vectors."),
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
          "Both replay a seeded stream at 300 operations per second over vectors of 768 numbers ([Cohere embeddings](https://docs.cohere.com/docs/embeddings) of Wikipedia text, from the [Big ANN Benchmarks](https://github.com/harsha-simhadri/big-ann-benchmarks)). At 100,000 vectors the sliding window replaces the rows about three times over. At 1,000,000 it replaces a little more than half of them, so it says less about very long use there.",
        ],
      },
      {
        id: "fairness",
        navLabel: "Fairness",
        eyebrow: "Fairness",
        title: "What is equal, what is not, and the machine.",
        body: [
          "Within a test, every library gets the same rows, the same stream, the same pace, the same kind of core, 2 CPUs, 2 threads, and the same memory limit. Each is built with its own [default settings](https://github.com/humemai/streaming-vector-bench/blob/main/kit/settings.tsv). Only the search effort is chosen, to reach the same recall target, on queries that are not scored. A library has three runs of each test, or five when the first three did not agree, by a [rule that was fixed before the runs](https://github.com/humemai/streaming-vector-bench/blob/main/docs/method.md#repeats).",
          "[Not everything is equal](https://github.com/humemai/streaming-vector-bench/blob/main/docs/fairness.md). A library starts with 8-bit vectors and takes a wider form if it cannot reach the recall target after loading. We wrote the [adapters](https://github.com/humemai/streaming-vector-bench/tree/main/adapters) that call the libraries, and their authors might call them better. Where a library has no clean-up for deleted rows, the adapter rebuilds its index. Some libraries run on a Java virtual machine, and their memory mostly shows the heap they were given. Several runs share the machine at once.",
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
          "Among benchmarks, the streaming track of the [Big ANN competition](https://arxiv.org/abs/2409.17424) [1] runs adds and deletes on 10 million vectors or more. [ann-benchmarks](https://github.com/erikbern/ann-benchmarks) [2] compares many libraries on data that does not change, and the streaming case of [VectorDBBench](https://github.com/zilliztech/VectorDBBench) [3] adds vectors, mostly to databases and services. [CANDY](https://arxiv.org/abs/2406.19651) [4] compares algorithms under continuous adds, and it already split query time into the wait for pending writes and the search itself. Our search times with waits include that wait. [CANDOR-Bench](https://doi.org/10.1145/3786630) [5] runs adds and deletes on 19 algorithms, most of them research code. A recent [comparison of libraries at equal recall](https://arxiv.org/abs/2612.14076) keeps the data fixed [6]. Two smaller projects, [quiver](https://github.com/meryambn/quiver) and [VectorProof](https://github.com/gaurangp22/VectorProof), test adds and deletes on one or two implementations [7, 8].",
          "Research on indexes that change includes [FreshDiskANN](https://arxiv.org/abs/2105.09613) [9], which shows that simple deletes make graph indexes lose recall, [IP-DiskANN](https://arxiv.org/abs/2502.13826) [10], which repairs the graph at each delete, work on [rows that become unreachable](https://arxiv.org/abs/2407.07871) in [HNSW](https://arxiv.org/abs/1603.09320) [11], a [comparison of ways to delete](https://arxiv.org/abs/2512.06200) [12], and methods for [compressed](https://arxiv.org/abs/2402.02044), [disk](https://arxiv.org/abs/2410.14452), [cluster](https://arxiv.org/abs/2411.00970), and [concurrent](https://arxiv.org/abs/2507.19802) indexes [13, 14, 15, 16].",
          `1. Harsha Vardhan Simhadri, Martin Aumüller, Amir Ingber, et al. [Results of the Big ANN: NeurIPS'23 competition](https://arxiv.org/abs/2409.17424). arXiv:2409.17424, 2024.
2. Erik Bernhardsson et al. [ann-benchmarks](https://github.com/erikbern/ann-benchmarks). Software repository, GitHub, since 2015.
3. Zilliz. [VectorDBBench](https://github.com/zilliztech/VectorDBBench). Software repository, GitHub, since 2023.
4. Xianzhi Zeng, Zhuoyan Wu, Xinjing Hu, Xuanhua Shi, Shixuan Sun, and Shuhao Zhang. [CANDY: A Benchmark for Continuous Approximate Nearest Neighbor Search with Dynamic Data Ingestion](https://arxiv.org/abs/2406.19651). arXiv:2406.19651, 2024.
5. Mingqi Wang, Junyao Dong, Zhuoyan Wu, et al. [CANDOR-Bench: Benchmarking In-Memory Continuous ANNS under Dynamic Open-World Streams](https://doi.org/10.1145/3786630). Proceedings of the ACM on Management of Data (SIGMOD), 2026.
6. Marko Sladojevic and Marko Arsenović. [Evaluating Vector Search at Fixed Retrieval Quality: A Cross-Architecture CPU Benchmark of ANN Libraries](https://arxiv.org/abs/2612.14076). arXiv:2612.14076, 2026.
7. meryambn. [quiver](https://github.com/meryambn/quiver). Software repository, GitHub, 2026.
8. gaurangp22. [VectorProof](https://github.com/gaurangp22/VectorProof). Software repository, GitHub, 2026.
9. Aditi Singh, Suhas Jayaram Subramanya, Ravishankar Krishnaswamy, and Harsha Vardhan Simhadri. [FreshDiskANN: A Fast and Accurate Graph-Based ANN Index for Streaming Similarity Search](https://arxiv.org/abs/2105.09613). arXiv:2105.09613, 2021.
10. Haike Xu, Magdalen Dobson Manohar, Philip A. Bernstein, Badrish Chandramouli, Richard Wen, and Harsha Vardhan Simhadri. [In-Place Updates of a Graph Index for Streaming Approximate Nearest Neighbor Search](https://arxiv.org/abs/2502.13826). arXiv:2502.13826, 2025.
11. Wentao Xiao, Yueyang Zhan, Rui Xi, Mengshu Hou, and Jianming Liao. [Enhancing HNSW Index for Real-Time Updates: Addressing Unreachable Points and Performance Degradation](https://arxiv.org/abs/2407.07871). arXiv:2407.07871, 2024.
12. Tomohiro Yamashita, Daichi Amagata, and Yusuke Matsui. [How Should We Evaluate Data Deletion in Graph-Based ANN Indexes?](https://arxiv.org/abs/2512.06200) NeurIPS 2025 Workshop on Machine Learning for Systems; arXiv:2512.06200, 2025.
13. Cecilia Aguerrebere, Mark Hildebrand, Ishwar Singh Bhati, Theodore Willke, and Mariano Tepper. [Locally-Adaptive Quantization for Streaming Vector Search](https://arxiv.org/abs/2402.02044). arXiv:2402.02044, 2024.
14. Yuming Xu, Hengyu Liang, Jin Li, et al. [SPFresh: Incremental In-Place Update for Billion-Scale Vector Search](https://arxiv.org/abs/2410.14452). SOSP 2023; arXiv:2410.14452, 2024.
15. Jason Mohoney, Anil Pacaci, Shihabur Rahman Chowdhury, et al. [Incremental IVF Index Maintenance for Streaming Vector Search](https://arxiv.org/abs/2411.00970). arXiv:2411.00970, 2024.
16. Ziyu Zhang, Yuanhao Wei, Joshua Engels, and Julian Shun. [CleANN: Efficient Full Dynamism in Graph-based Approximate Nearest Neighbor Search](https://arxiv.org/abs/2507.19802). arXiv:2507.19802, 2025; published at SPAA 2026 as CleanANN.`,
        ],
      },
      {
        id: "limits",
        navLabel: "Limits",
        eyebrow: "Limits",
        title: "What these tables cannot tell you.",
        body: [
          "- One machine and one data set (768 numbers per vector, [cosine distance](https://en.wikipedia.org/wiki/Cosine_similarity)). Other data can order the libraries differently.\n- The processor has AVX2 and no AVX-512. On one with AVX-512 the order can differ.\n- No tuning. A library with better settings for this work would do better than shown.\n- Default settings differ in how much they spend on the build, so load time and recall are not independent.\n- One process and one writer. Searching while other threads write is not measured.\n- The data is in memory before a run starts, so cold disks are not measured.\n- At 1,000,000 vectors the sliding window says less about very long use.\n- Runs share the machine, so small differences mean little.\n- The adapters, including the clean-up rules, are part of what is measured.",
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
