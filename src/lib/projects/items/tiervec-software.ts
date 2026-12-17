import type { Project } from "../types";
import { tiervecBlob, tiervecDocsUrl, tiervecRepoUrl } from "../shared";

// The software page of tiervec: what it is, how to add it, a first example, and its status. The design and the
// measurements are on the research page (tiervec.ts). The example runs against the published 0.1.1 jar: it uses only
// calls that 0.1.1 and main both have, as the test programs of the repository do (NoIncubatorProbe.java).
export const tiervecSoftware: Project = {
  slug: "tiervec-software",
  title: "tiervec",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Docs and code.",
    sections: [
      {
        id: "what",
        navLabel: "What it is",
        eyebrow: "What it is",
        title: "A vector index that lives inside a database.",
        body: [
          "tiervec is a Rust library of vector indexes, with a C interface and Python and Node bindings. A database engine runs it in its own process, with no network between the engine and the index. It is written for an agent's memory: many small collections, a steady stream of small writes, deletes, and updates, and searches that must see a write at once.",
          "Its main class, `TieredIndex`, keeps recent vectors in a tail that every search scans exactly, and older ones in sealed graph segments that are merged in the background. A small collection is always scanned exactly. The [research page](/research/tiervec) explains the design and what has been measured.",
          "The core has few dependencies, and every kernel has a portable form that gives the same answer as the fast ones. The fast forms are picked at run time for the machine, so one build runs on any CPU. It is experimental: the API can change before 1.0, no database engine runs it yet, and no speed result is claimed.",
        ],
      },
      {
        id: "install",
        navLabel: "Install",
        eyebrow: "Install",
        title: "Build it from the repository.",
        body: [
          "The Rust crate, the Python wheels, and the npm packages are not published yet. Build from a clone of the repository: `cargo build --release` in the `rust` directory, or `uvx maturin build --release -m rust/py/Cargo.toml` for the Python wheel.",
          `The last Java release, 0.1.1 on Maven Central as \`ai.humem:tiervec\`, is not developed any more. [The changelog](${tiervecBlob("CHANGELOG.md")}) lists what changed since.`,
        ],
      },
      {
        id: "example",
        navLabel: "Example",
        eyebrow: "Example",
        title: "Add, search, delete.",
        body: [
          '~~~rust\nuse tiervec::{Config, Metric, Scratch, SearchParams, TieredIndex};\n\nlet tier = TieredIndex::create(3, Metric::Cosine, Config::defaults())?;\ntier.add(1, &[0.9, 0.1, 0.0])?;\ntier.add(2, &[0.0, 1.0, 0.0])?;\n\nlet mut scratch = Scratch::new();\nlet query = [1.0, 0.0, 0.0];\nlet hits = tier.search(&query, &SearchParams::new(1, 100), &mut scratch)?;\nprintln!("{}", hits[0].id);\n\ntier.delete(1)?;\nlet hits = tier.search(&query, &SearchParams::new(1, 100), &mut scratch)?;\nprintln!("{}", hits[0].id);\n~~~',
          "That prints `1`, then `2`. The next search finds a new vector at once, and after the delete it no longer returns it. An id is a `long` that the database chooses, such as its own record id. A filter of allowed ids can be added to the search parameters.",
        ],
      },
      {
        id: "host",
        navLabel: "Host contract",
        eyebrow: "Host contract",
        title: "What the database gives, and what it gets.",
        body: [
          "The database keeps the records and owns transactions, persistence, and recovery. It hands tiervec ids, vectors, and filters of allowed ids.",
          `tiervec keeps only state that it can rebuild from those records, and a committed vector is found by the next search. [The host contract](${tiervecBlob("docs/PROVIDER-CONTRACT.md")}) marks each of its lines as built, partly built, or planned.`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Rust only, with bindings and a C interface.",
        body: [
          "**One implementation.** The Java implementation was removed on 2026-12-17, and its last state stays on the `java-final` branch. Rust is the only implementation. Results measured with the Java build are marked as Java-era on the [research page](/research/tiervec).",
          `**Rust.** The core has the tiered index, the write path, the flat and IVF indexes, and a SQLite adapter that stores the index inside the host's database file. Bindings exist for C, Python, and Node. ArcadeDB will call the core through the C interface, in one JAR with a native library per platform. None of this is published, and its API can change at any time ([the Rust README](${tiervecBlob("rust/README.md")})).`,
          "**Not yet.** No database engine runs it, no speed result is established, and there is no stable API before 1.0.",
        ],
      },
    ],
  },
  summary:
    "A Rust library of vector indexes for agent memory inside a database engine. A new vector is found by the next search. Experimental.",
  image: {
    src: "/images/projects/project-tiervec.png",
    alt: "Illustration of three solid blocks of falling height and a small open box holding a rose circle on one baseline, standing for sealed segments and a fresh vector that the next search finds.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "Docs", href: tiervecDocsUrl },
    { label: "tiervec repository", href: tiervecRepoUrl },
    { label: "tiervec research page", href: "/research/tiervec" },
  ],
};
