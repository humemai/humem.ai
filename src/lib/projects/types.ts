import type { Section } from "./sections";

export type ProjectAcknowledgements =
  | string
  | {
      text: string;
      link?: {
        label: string;
        href: string;
      };
      trailingText?: string;
    };

export type ProjectEditorialFigureGridItem = {
  label?: string;
  title?: string;
  image: {
    src: string;
    alt: string;
  };
};

export type ProjectEditorialBodyBlock =
  | string
  | {
      type: "figureGrid";
      columns?: 1 | 2 | 3 | 4;
      caption: string;
      items: ProjectEditorialFigureGridItem[];
    }
  // Renders measurements from src/data/*.json rather than from this file.
  // Benchmark numbers move every time the suite is re-run, so hard-coding them
  // into a project page guarantees the page and the data drift apart. The
  // block names a table; the numbers, the image digests and the fairness
  // conditions all travel with the data.
  // The dataset-level conditions (cpuset, memory accounting, medians,
  // defaults, pins, durability) that hold for every table. They travel with
  // the data and were exported for weeks before anything rendered them.
  | {
      type: "benchmarkConditions";
    }
  // The machine the payload says every row ran on (processor, memory, storage,
  // operating system, pinned cores), read from the data rather than typed.
  | {
      type: "benchmarkMachine";
    }
  // The page's statement of its own engine release and rerun: a stamp line (instrument, ArcadeDB release, generation date) and the status
  // sentences, read from the payload's `status`, which the benchmark tooling writes from page_status.json (humemai/mmdbbench#173).
  | {
      type: "benchmarkStatus";
    }
  // The skeleton publish's two exception lists: the invariants it waives and
  // the tables it cannot draw (DECISIONS #86). They travel with the data, so
  // the block renders nothing once the payload is a real campaign one.
  | {
      type: "skeletonNotes";
    }
  // Text the reader opens on demand: a summary line and blocks inside a details element (MMDBBench run pages).
  | {
      type: "details";
      summary: string;
      body: ProjectEditorialBodyBlock[];
    }
  // A lane or table with no result in this run, said in one line in place of a table.
  | {
      type: "notRun";
      text: string;
    }
  // A table copied from a paper: the same widths and phone layout as a benchmarkTable, but its cells are given here.
  | {
      type: "paperTable";
      caption: string;
      columns: string[];
      rows: string[][];
      /** Lets the last column wrap, for a column of sentences. */
      wrapLast?: boolean;
    }
  | {
      type: "benchmarkTable";
      /** Table `id` in the dataset (for ArcadeDB: l3s, l3d, l2, l1, l1tpc, e2). */
      tableId: string;
      /** Optional: restrict to one scale tier, e.g. "medium". */
      scale?: string;
      /** Optional lead-in shown above the table. */
      caption?: string;
      /**
       * Show each backend's pinned sha256 image digest. On by default for
       * cross-engine tables: "which version did you benchmark" is the first
       * question a published comparison gets, and a digest answers it exactly.
       */
      showDigests?: boolean;
    };

export type ProjectEditorialPage = {
  layout?: "default" | "editorial";
  problemHeading?: string;
  solutionHeading?: string;
  impactHeading?: string;
  highlightsHeading?: string;
  linksHeading?: string;
  sections?: {
    id: string;
    navLabel: string;
    eyebrow: string;
    title: string;
    body: ProjectEditorialBodyBlock[];
    figure?: {
      label: string;
      title: string;
      caption: string;
      points?: string[];
      image?: {
        src: string;
        alt: string;
      };
    };
  }[];
  highlights?: {
    title: string;
    description: string;
  }[];
};

export type Project = {
  slug: string;
  title: string;
  /** Where a peer-reviewed paper was accepted, as a short label such as "ISWC 2026". Shown on the card and above the title. */
  venue?: string;
  summary: string;
  /** A second card in the other section, written for that section; it links to this project's canonical page. */
  crossListing?: {
    section: Section;
    summary: string;
    /** Anchor on the canonical page the card opens, e.g. "papers". */
    anchor?: string;
  };
  featuredPage?: {
    problemHeading: string;
    solutionHeading: string;
    acknowledgementsHeading?: string;
  };
  editorialPage?: ProjectEditorialPage;
  image?: {
    src: string;
    alt: string;
  };
  funding?: string;
  sponsor?: {
    name: string;
    href: string;
    logoSrc: string;
    logoAlt: string;
  };
  problem: string;
  solution: string;
  impact?: string;
  acknowledgements?: ProjectAcknowledgements;
  links: { label: string; href: string }[];
};
