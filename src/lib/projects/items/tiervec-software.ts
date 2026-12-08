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
          "tiervec is a Java library of vector indexes. A database engine runs it in its own process, with no network between the engine and the index. It is written for an agent's memory: many small collections, a steady stream of small writes, deletes, and updates, and searches that must see a write at once.",
          "Its main class, `TieredIndex`, keeps recent vectors in a tail that every search scans exactly, and older ones in sealed graph segments that are merged in the background. A small collection is always scanned exactly. The [research page](/research/tiervec) explains the design and what has been measured.",
          "It is pure Java, with no dependency at run time. It is experimental: the API can change in any 0.x release, no database engine runs it yet, and no speed result is claimed.",
        ],
      },
      {
        id: "install",
        navLabel: "Install",
        eyebrow: "Install",
        title: "Add it with Maven.",
        body: [
          "tiervec is on Maven Central as `ai.humem:tiervec`. It needs JDK 21 or newer.",
          "~~~xml\n<dependency>\n  <groupId>ai.humem</groupId>\n  <artifactId>tiervec</artifactId>\n  <version>0.1.1</version>\n</dependency>\n~~~",
          `0.1.1 is the newest release. Many changes on the main branch are not released yet, and [the changelog](${tiervecBlob("CHANGELOG.md")}) lists them.`,
          "The fast kernels use the Java Vector API, which is still an incubator module in these JDKs. Start the JVM with `--add-modules jdk.incubator.vector` to use them. Without it, every kernel falls back to plain Java code and gives the same answers.",
        ],
      },
      {
        id: "example",
        navLabel: "Example",
        eyebrow: "Example",
        title: "Add, search, delete.",
        body: [
          "~~~java\nimport ai.humem.tiervec.Hit;\nimport ai.humem.tiervec.Metric;\nimport ai.humem.tiervec.TieredIndex;\n\npublic class Example {\n    public static void main(String[] args) {\n        try (TieredIndex index = new TieredIndex(3, Metric.COSINE)) {\n            index.add(1, new float[] {0.9f, 0.1f, 0.0f});\n            index.add(2, new float[] {0.0f, 1.0f, 0.0f});\n\n            float[] query = {1.0f, 0.0f, 0.0f};\n            Hit[] hits = index.search(query, 1, null);\n            System.out.println(hits[0].id());\n\n            index.delete(1);\n            hits = index.search(query, 1, null);\n            System.out.println(hits[0].id());\n        }\n    }\n}\n~~~",
          "That prints `1`, then `2`. The next search finds a new vector at once, and after the delete it no longer returns it. An id is a `long` that the database chooses, such as its own record id. The third argument of `search` is a filter of allowed ids, and `null` allows them all.",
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
        title: "JVM, native image, and a Rust build in progress.",
        body: [
          "**JVM.** CI builds and tests it on JDK 21 and 25 on Linux x86-64, and runs the fast tests on Linux arm64, macOS arm64, and Windows x64.",
          "**Native image.** It builds into a GraalVM native image. Smoke tests build and run an image on four platforms and compare every answer with an exact scan. They do not cover the segment files or concurrent writers, and no image is published.",
          `**Rust.** A Rust build exists and today it reads the segment files that the Java library writes, and searches them. It cannot write yet. The goal is the same capabilities as the Java library, so that a database written in Rust can use tiervec the way ArcadeDB uses the Java build, with the segment file as the shared contract, checked in both directions. Bindings for C, Python, and Node are planned on top of the Rust core. None of this is published, and its API can change at any time ([what exists and what is missing](${tiervecBlob("docs/RUST-PARITY.md")})).`,
          "**Not yet.** No database engine runs it, no speed result is established, and there is no stable API before 1.0.",
        ],
      },
    ],
  },
  summary:
    "A Java library of vector indexes for agent memory inside a database engine. A new vector is found by the next search. Experimental, on Maven Central.",
  image: {
    src: "/images/projects/project-tiervec.png",
    alt: "Illustration of three solid blocks of falling height and a small open box holding a rose circle on one baseline, standing for sealed segments and a fresh vector that the next search finds.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "Docs", href: tiervecDocsUrl },
    { label: "tiervec repository", href: tiervecRepoUrl },
    { label: "Maven Central", href: "https://central.sonatype.com/artifact/ai.humem/tiervec" },
    { label: "tiervec research page", href: "/research/tiervec" },
  ],
};
