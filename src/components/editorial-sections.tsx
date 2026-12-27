import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./editorial-sections.module.css";

type EditorialSectionProps = {
  id?: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  figure?: ReactNode;
  bodyVariant?: "copy" | "acknowledgements";
};

type EditorialSectionFigureProps = {
  label: string;
  title: string;
  caption: string;
  imageSrc?: string;
  imageAlt?: string;
  points?: string[];
};

type EditorialFigureGridProps = {
  items: Array<{
    label?: string;
    title?: string;
    imageSrc: string;
    imageAlt: string;
  }>;
  caption: string;
  columns?: 1 | 2 | 3 | 4;
};

type EditorialLinkItem = {
  href: string;
  content: ReactNode;
  actionLabel?: string;
};

type EditorialLinkSectionProps = {
  eyebrow: string;
  title: string;
  links: EditorialLinkItem[];
};

function joinClassNames(...values: Array<string | undefined | false>) {
  return values.filter(Boolean).join(" ");
}

export function EditorialSection({
  id,
  eyebrow,
  title,
  children,
  figure,
  bodyVariant = "copy",
}: EditorialSectionProps) {
  return (
    <section className={styles.section} id={id}>
      <div className={styles.lead}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={styles.title}>{title}</h2>
      </div>
      {figure}
      {/* data-prose-column opts this container into the contract in
          globals.css: the gap is the only vertical spacing, children carry no
          margins. New block types added here inherit the rhythm instead of
          each picking a number. */}
      <div
        data-prose
        data-prose-column
        className={joinClassNames(bodyVariant === "acknowledgements" ? styles.acknowledgementsBody : styles.body)}
      >
        {children}
      </div>
    </section>
  );
}

export function EditorialSectionFigure({
  label,
  title,
  caption,
  imageSrc,
  imageAlt,
  points,
}: EditorialSectionFigureProps) {
  return (
    <figure className={styles.figure}>
      <p className={styles.figureLabel}>{label}</p>
      <div className={styles.figurePanel}>
        {imageSrc && imageAlt ? (
          <div className={styles.figureImageWrap}>
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              className={styles.figureImage}
              sizes="(min-width: 1024px) 34vw, 100vw"
            />
          </div>
        ) : null}
        <p className={styles.figureTitle}>{title}</p>
        {points?.length ? (
          <ul className={styles.figurePoints}>
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <figcaption className={styles.figureCaption}>{caption}</figcaption>
    </figure>
  );
}

export function EditorialFigureGrid({ items, caption, columns = 2 }: EditorialFigureGridProps) {
  const gridStyle = {
    ["--editorial-figure-grid-columns" as string]: columns,
  } as CSSProperties;

  return (
    <figure className={styles.figureGrid}>
      <div className={styles.figureGridItems} style={gridStyle}>
        {items.map((item) => {
          return (
            <div className={styles.figureGridItem} key={`${item.imageSrc}-${item.imageAlt}`}>
              {/* Charts in editorial grids must preserve their full intrinsic aspect ratio. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageSrc} alt={item.imageAlt} className={styles.figureGridImage} loading="lazy" />
            </div>
          );
        })}
      </div>
      <figcaption className={styles.figureGridCaption}>{caption}</figcaption>
    </figure>
  );
}

/**
 * A cell is a measured statistic, or, on a table derived from the other
 * tables rather than from rows (the multi-model coverage table), a short
 * text with no number behind it, or a query that timed out at its budget.
 */
export type BenchmarkStat = {
  /** Marked by the payload as the best of its column, or as a tie with the best. Read only in a table with `best_marked`. */
  best?: boolean;
  median: number;
  min: number;
  max: number;
  n: number;
  text?: string;
  /** The query was killed at its time budget in most repetitions: a censored result with no latency (no median, min or max). */
  timed_out?: boolean;
  budget_s?: number;
};

export type BenchmarkTable = {
  id: string;
  title: string;
  dataset: string;
  conditions: string[];
  columns: string[];
  /** Scales the comparators reach but we have no publishable row for. */
  withheld_scales: string[];
  withheld_reason: string | null;
  source_path: string | null;
  source_url: string | null;
  source_paths?: string[];
  source_urls?: string[];
  /** Per column: "up" (higher is better) or "down" (lower is better). */
  directions?: Record<string, string>;
  /** The payload marks the best cells itself (`best` on the stat, ties included), so the page prints those marks and chooses none. */
  best_marked?: boolean;
  /** Declared gaps: a cell that did not finish or cannot be expressed, with the reason. Always visible. */
  gaps?: string[];
  entries: BenchmarkEntry[];
};

/**
 * Shape of the benchmark payload an MMDBBench page reads (none is published until the first results, November 2026). Declared here rather than
 * inferred, because a direct JSON import narrows every null to `null` and
 * every metric key to the literals present in the first table, so the inferred
 * type stops matching as soon as a lane reports a different metric set.
 */
export type BenchmarkStatus = {
  /** One line: the instrument, the ArcadeDB release of the rows and the day the data was generated. */
  stamp: string;
  /** The status sentences: which release the rows are, what the rerun does to them, which sizes keep their rows. */
  lines: string[];
};

export type BenchmarkDataset = {
  source: string;
  generator: string;
  arcadedb_version: string;
  conditions: string[];
  provenance_note: string;
  hosts_recorded: string[];
  tables: BenchmarkTable[];
  /** The page's stamp line and status sentences, written from page_status.json by the export. Read by the MMDBBench page. */
  status?: BenchmarkStatus;
  /** The machine the rows ran on, as the export writes it. Read by the MMDBBench page. */
  setup?: {
    hosts?: Record<string, { cpu?: string; memory?: string; storage?: string; os?: string }>;
    cpuset?: string;
  };
  /**
   * Skeleton fields (DECISIONS #86), present and false/empty on a real
   * payload. Declared here rather than only where a page reads
   * them, because the setup section renders two of them as a body block and
   * the block is typed against this dataset.
   */
  skeleton?: boolean;
  skeleton_banner?: string | null;
  gates_waived?: string[];
  skeleton_absent_tables?: Record<string, string>;
  /**
   * Tables this payload does not carry BECAUSE THEY HAVE NOT BEEN MEASURED
   * YET at this pin, mapped to the reason a reader should see.
   *
   * A campaign lands one lane at a time, so a payload published
   * between stages legitimately lacks most of the page's tables. Without
   * this, the table block renders null and the reader meets a section
   * heading, prose about numbers, and no numbers -- which reads as a broken
   * page rather than as work in progress. Distinct from
   * `skeleton_absent_tables`, which only renders while `skeleton` is true and
   * describes what a laptop placeholder could never produce.
   */
  pending_tables?: Record<string, string>;
};

export type BenchmarkEntry = {
  backend: string;
  is_arcadedb: boolean;
  scale: string;
  /**
   * Corpus size for the Scale column. `scale` is the harness's tier name
   * ("small", "deep10m"), which is a grouping key and means different sizes in
   * different lanes; this is what a reader should see. Tables whose tier names
   * are already sizes omit it.
   */
  scale_label?: string | null;
  workload: string;
  n_docs: string | null;
  deployment: string;
  precision?: string | null;
  /** How a cross-model row gets to the vector, the graph, and the record: built in, an extension, separate products, or node properties. */
  models?: string | null;
  image: string | null;
  version_name: string | null;
  host: string | null;
  metrics: Record<string, BenchmarkStat>;
  /**
   * The served ArcadeDB row's sensitivity twin: the same cell timed through the benchmark's own lean HTTP client instead of
   * the vendor's official one. Printed on a labelled row under its headline row, never pooled into the headline, never the
   * best value of a column. Carries only the metric labels the headline row has.
   */
  client_twin?: { client: string | null; metrics: Record<string, BenchmarkStat> };
};

export type EditorialBenchmarkTableProps = {
  title: string;
  dataset: string;
  columns: string[];
  entries: BenchmarkEntry[];
  conditions: string[];
  gaps?: string[];
  caption?: string;
  showDigests?: boolean;
  withheldScales?: string[];
  withheldReason?: string | null;
  sourcePath?: string | null;
  sourceUrl?: string | null;
  sourcePaths?: string[] | null;
  sourceUrls?: string[] | null;
  directions?: Record<string, string> | null;
  bestMarked?: boolean;
};

// A RATIO READS AS A MULTIPLE. "17.66" in a column called "cost of waiting"
// left the reader to work out that it meant 17.66 times the other cell; "17.7x"
// says it (2026-09-25). Named here because a ratio column carries no unit in
// its name for a suffix rule to key on, unlike " ms" and "/s".
const RATIO_COLUMNS = new Set(["cost of waiting", "gain", "vs Java"]);

function formatStat(stat: BenchmarkStat | undefined, column?: string) {
  if (!stat) return "—";
  // A query that hit its budget did not finish: say so and print no number, since the time on the row is only a lower bound.
  if (stat.timed_out) return stat.budget_s ? `timed out (${stat.budget_s} s budget)` : "timed out";
  // A derived text cell prints as written; it has no median to format.
  if (stat.text !== undefined) return stat.text;
  const v = stat.median;
  // Two decimals below ten and one above, whatever the value: a ratio of
  // exactly 1 is "1.00x", not the count-style "1" the integer rule below gives.
  if (column && RATIO_COLUMNS.has(column)) return `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}x`;
  // A latency recorded as exactly zero is below the lane's resolution, not
  // free: SQLite's index-backed newest reading takes about 4 us and the lane
  // rounded it to 0.00 ms (2026-09-12). Say what is known.
  if (v === 0 && column?.endsWith(" ms")) return "<0.01";
  // A rate is a count per second; its decimals mean nothing to a reader.
  if (column?.endsWith("/s")) {
    if (v >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
    if (v >= 1e4) return `${Math.round(v / 1000).toLocaleString()}k`;
    return Math.round(v).toLocaleString();
  }
  // Medians only. The min-max spread made every cell three numbers wide, which
  // is unreadable on a phone and was the main reason the table forced the page
  // to scroll sideways. If you change this, change the caption in
  // EditorialBenchmarkTable with it: when the spread was dropped here the
  // caption was left claiming "the full range in brackets", so the page spent
  // two days describing a column it no longer had.
  // Read as a quantity, not as an accounting figure. "1,861,236" and "40,071"
  // are precise to a digit nobody uses and take a second each to parse; a
  // throughput column of them takes a while to compare. The k/M threshold sits
  // at ten thousand because that is where the comma grouping starts costing
  // more than it gives. Full precision stays in the JSON, which is what the
  // gates read.
  // Counts print as counts: "0 of 40 torn" is 0, not 0.00, and 40 trials
  // is 40, not 40.0. A latency or a recall is not a count, so a value that
  // happens to be whole keeps the decimals of its column: a recall of 1 beside
  // 0.96 read as another kind of number.
  const measured = Boolean(column && /\bms\b|recall@/.test(column));
  if (Number.isInteger(v) && v < 1e4 && !measured) return v.toLocaleString();
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e4) return `${Math.round(v / 1000).toLocaleString()}k`;
  if (v >= 1000) return Math.round(v).toLocaleString();
  if (v >= 10) return v.toFixed(1);
  // Below a tenth, two decimals printed "0.00" for LadybugDB's 4.5 MB at SF1
  // and made a small footprint look like none. Two significant digits.
  if (v > 0 && v < 0.1) return v.toPrecision(2);
  return v.toFixed(2);
}

/**
 * Drop the deployment from a label when the table already has a Mode column.
 *
 * "ArcadeDB (embedded)" next to a Mode column reading "embedded" says the same
 * thing twice, on every ArcadeDB row of five tables. Stripped here rather than
 * in the exporter because it is a presentation decision that depends on
 * whether Mode is rendered, and because the JSON label is what page_check pins
 * to the paper: changing the data would move a gate's key for a cosmetic
 * reason.
 *
 *   "ArcadeDB (embedded)"        -> "ArcadeDB"
 *   "ArcadeDB (embedded, fp32)"  -> "ArcadeDB (fp32)"
 *   "ArcadeDB (server, int8)"    -> "ArcadeDB (int8)"
 */
function stripQualifiers(label: string, ...tokens: Array<string | null | undefined>) {
  let out = label;
  for (const t of tokens) {
    if (!t) continue;
    out = out.replace(new RegExp(`\\(${t}(,\\s*)?`, "i"), "(");
    out = out.replace(new RegExp(`,\\s*${t}(?=\\))`, "i"), "");
  }
  return out.replace(/\s*\(\s*\)\s*$/, "").trim();
}

function shortDigest(image: string | null) {
  if (!image) return "in-process";
  const at = image.indexOf("@sha256:");
  if (at === -1) return image;
  return `${image.slice(0, at)}@${image.slice(at + 8, at + 20)}…`;
}

/** A paper's table: **bold** marks the best value, as in the paper, and [words](https://...) are a link. */
function paperCell(cell: string) {
  if (cell === "✅" || cell === "❌") {
    return (
      <span role="img" aria-label={cell === "✅" ? "Yes" : "No"}>
        {cell}
      </span>
    );
  }
  return cell.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https:[^)\s]+\))/).map((part, index) => {
    // biome-ignore-start lint/suspicious/noArrayIndexKey: the parts of a split string have no identity but their position
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\((https:[^)\s]+)\)$/);
    if (!link) return part;
    return (
      <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer">
        {link[1]}
      </a>
    );
    // biome-ignore-end lint/suspicious/noArrayIndexKey: see above
  });
}

export function EditorialPaperTable({
  caption,
  columns,
  rows,
  wrapLast,
}: {
  caption: string;
  columns: string[];
  rows: string[][];
  wrapLast?: boolean;
}) {
  return (
    <figure className={styles.benchmarkTable}>
      <p className={styles.benchmarkLead}>{caption}</p>
      <div className={styles.benchmarkScroll}>
        <table className={styles.benchmarkGrid}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>
                <th scope="row">{paperCell(row[0])}</th>
                {row.slice(1).map((cell, index) => (
                  <td
                    key={columns[index + 1]}
                    data-label={columns[index + 1]}
                    className={wrapLast && index + 2 === row.length ? styles.benchmarkWrap : undefined}
                  >
                    <span>{paperCell(cell)}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export function EditorialBenchmarkTable({
  title,
  dataset,
  columns,
  entries,
  conditions,
  gaps = [],
  caption,
  showDigests = true,
  withheldScales = [],
  withheldReason,
  sourcePath,
  sourceUrl,
  sourcePaths,
  sourceUrls,
  directions,
  bestMarked = false,
}: EditorialBenchmarkTableProps) {
  const showMode = new Set(entries.map((e) => e.deployment)).size > 1;
  // Always: the reader asked what size every row ran at, not only where a
  // table mixes sizes (2026-09-11).
  const showScale = true;
  // A no-break space, so a wrapped header never leaves its arrow on a line alone.
  const arrow = (column: string) =>
    directions?.[column] === "up" ? " ↑" : directions?.[column] === "down" ? " ↓" : "";
  // A wrapped header breaks between words, never inside "new-order" or
  // "1-hop": at 768px "NEW-" alone on a line read as a typo.
  const headerLabel = (column: string) =>
    column.split(" ").flatMap((word, i) => {
      const node = word.includes("-") ? (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of a split label have no identity but their position
        <span key={i} className={styles.benchmarkWord}>
          {word}
        </span>
      ) : (
        word
      );
      return i === 0 ? [node] : [" ", node];
    });
  // The best value in each column, within one size, is bold: lowest where
  // the arrow points down, highest where it points up. Columns without a
  // direction (counts, trials) have no best. A single row in a size is not
  // "best" at anything. A table whose payload marks its best cells (ties
  // included) prints those marks, and nothing is chosen here.
  const bestByScaleColumn = new Map<string, number>();
  const rowsByScale = new Map<string, number>();
  for (const entry of entries) {
    const scaleKey = String(entry.scale);
    rowsByScale.set(scaleKey, (rowsByScale.get(scaleKey) ?? 0) + 1);
  }
  for (const column of columns) {
    const dir = directions?.[column];
    if (dir !== "up" && dir !== "down") continue;
    for (const entry of entries) {
      const v = entry.metrics[column]?.median;
      if (v === undefined || v === null) continue;
      const k = `${entry.scale}|${column}`;
      const cur = bestByScaleColumn.get(k);
      if (cur === undefined || (dir === "up" ? v > cur : v < cur)) bestByScaleColumn.set(k, v);
    }
  }
  const isBest = (entry: BenchmarkEntry, column: string) => {
    if (bestMarked) return entry.metrics[column]?.best === true;
    const v = entry.metrics[column]?.median;
    if (v === undefined || v === null) return false;
    if ((rowsByScale.get(String(entry.scale)) ?? 0) < 2) return false;
    return bestByScaleColumn.get(`${entry.scale}|${column}`) === v;
  };
  // Precision earns a column wherever any row states one. Dense states it for
  // every engine; sparse states it for ours only, and the comparators render a
  // dash because their weight encoding has not been audited, which is a true
  // thing to show rather than a blank that reads as "same as above".
  const showPrecision = entries.some((e) => e.precision);
  // The cross-model tables say per row how the engine gets to the three models.
  const showModels = entries.some((e) => e.models);
  // One line per DISTINCT build. The key is the build itself, NOT the row that
  // used it: keying on the row label made the time-series table list one
  // ArcadeDB build twice, because two arms of the same engine spell their
  // version differently, and made the deployment table list one build six
  // times, once per result size. If a table genuinely does mix two builds of
  // one engine they differ in the key and both lines still show, which is the
  // fairness problem this block exists to expose.
  //
  const buildsByIdentity = new Map<
    string,
    { key: string; backends: string[]; build: string | null; image: string | null }
  >();
  for (const entry of entries) {
    if (!entry.version_name && !entry.image) continue;
    const key = [entry.version_name ?? "", entry.image ?? ""].join("|");
    const seen = buildsByIdentity.get(key);
    if (seen) {
      if (!seen.backends.includes(entry.backend)) seen.backends.push(entry.backend);
    } else {
      buildsByIdentity.set(key, {
        key,
        backends: [entry.backend],
        build: entry.version_name,
        image: entry.image,
      });
    }
  }
  const builds = [...buildsByIdentity.values()];

  return (
    <figure className={styles.benchmarkTable}>
      {caption ? <p className={styles.benchmarkLead}>{caption}</p> : null}
      <div className={styles.benchmarkScroll}>
        <table className={styles.benchmarkGrid}>
          <caption className={styles.benchmarkCaption}>
            {title} <span className={styles.benchmarkDataset}>{dataset}</span>
          </caption>
          <thead>
            <tr>
              <th scope="col">Engine</th>
              {showMode ? <th scope="col">Mode</th> : null}
              {showPrecision ? <th scope="col">Precision</th> : null}
              {showScale ? <th scope="col">Size</th> : null}
              {columns.map((column) => (
                <th scope="col" key={column}>
                  {headerLabel(column)}
                  {arrow(column)}
                </th>
              ))}
              {showModels ? <th scope="col">Models</th> : null}
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) => {
              const rowKey = `${entry.backend}-${entry.deployment}-${entry.precision ?? ""}-${entry.scale}-${entry.workload}`;
              const twin = entry.client_twin;
              // The row label is the headline row's, so the twin line reads as the same engine, cell and size.
              const cells = (stats: Record<string, BenchmarkStat>, best: boolean) => (
                <>
                  {showMode ? <td data-label="Mode">{entry.deployment}</td> : null}
                  {showPrecision ? <td data-label="Precision">{entry.precision ?? "—"}</td> : null}
                  {showScale ? <td data-label="Size">{entry.scale_label ?? entry.scale}</td> : null}
                  {columns.map((column) => (
                    <td key={column} data-label={column}>
                      {best && isBest(entry, column) ? (
                        <strong>{formatStat(stats[column], column)}</strong>
                      ) : (
                        formatStat(stats[column], column)
                      )}
                    </td>
                  ))}
                  {showModels ? <td data-label="Models">{entry.models ?? "—"}</td> : null}
                </>
              );
              const rows = [
                <tr
                  // deployment is part of the key. It was not, and it did not
                  // need to be while every label carried "(embedded)" or
                  // "(server)"; stripping those makes l1's two ArcadeDB rows
                  // share a backend, scale and workload, which is the same
                  // duplicate-key collision Elasticsearch hit on l3s.
                  key={rowKey}
                  className={entry.is_arcadedb ? styles.benchmarkOwnRow : undefined}
                >
                  <th scope="row">
                    {stripQualifiers(
                      entry.backend,
                      showMode ? entry.deployment : null,
                      showPrecision ? entry.precision : null,
                    )}
                  </th>
                  {cells(entry.metrics, true)}
                </tr>,
              ];
              if (twin && Object.keys(twin.metrics).length > 0) {
                rows.push(
                  <tr key={`${rowKey}-twin`} className={styles.benchmarkTwinRow}>
                    <th scope="row">
                      {`Sensitivity: ${twin.client ?? "lean"} client`}
                      <span className={styles.benchmarkTwinNote}>not part of the headline</span>
                    </th>
                    {cells(twin.metrics, false)}
                  </tr>,
                );
              }
              return rows;
            })}
          </tbody>
        </table>
      </div>
      {/* NO shared protocol sentence here. It is stated ONCE in the
          Reproducing section. Rendered per table it appeared 8 times on one
          page, which is what a reader notices before they notice the
          numbers. Only per-table facts belong below: the source file, and
          conditions that differ table to table. */}
      <figcaption className={styles.benchmarkConditions}>
        {/* A table can draw on more than one artifact. l3d does: the small
            tier from the frozen campaign rows, DEEP-10M from the matched
            multipass overlay. When this rendered a single path it printed
            "runs_paper.csv" beneath nine rows that are not in that file.
            Falls back to the single-path fields so an older data file still
            renders. */}
        {(sourcePaths?.length ? sourcePaths : sourcePath ? [sourcePath] : []).length > 0 ? (
          <p className={styles.benchmarkSource}>
            Measured rows:{" "}
            {(sourcePaths?.length ? sourcePaths : [sourcePath as string]).map((p, i) => {
              // A path with a placeholder (dense_mp5_<pin>) names an untracked folder of the bench host: it has no page, so it is text, not a link.
              const href = p.includes("<") ? undefined : (sourceUrls?.[i] ?? sourceUrl ?? undefined);
              return (
                <span key={p}>
                  {i > 0 ? ", " : ""}
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      <code>{p}</code>
                    </a>
                  ) : (
                    <code>{p}</code>
                  )}
                </span>
              );
            })}
          </p>
        ) : null}
        {showDigests && builds.length > 0 ? (
          <details className={styles.benchmarkBuilds}>
            <summary>Exact builds measured</summary>
            <ul>
              {builds.map((b) => (
                <li key={b.key}>
                  {/* The build string already starts with the engine name
                      ("arcadedb 26.8.1"), so naming the rows that used it just
                      repeats the table's first column: "arcadedb (native
                      TIMESERIES), arcadedb (document path) arcadedb 26.8.1".
                      The row labels appear only when there is no version to
                      print, where they are the sole identification. */}
                  {b.build ? b.build : <strong>{b.backends.join(", ")}</strong>}
                  {b.image ? (
                    /* The digest is cut for reading; the title carries the
                       whole image reference (design system, Data display,
                       rule 6). */
                    <code title={b.image}> {shortDigest(b.image)}</code>
                  ) : builds.some((o) => o !== b && o.build === b.build) ? (
                    /* Same version, two artifacts: the in-process wheel and the
                       pinned server image. The image line identifies itself by
                       its digest; without this the wheel line is a bare repeat
                       of it. Only added where the collision exists, so tables
                       of purely in-process engines stay clean. */
                    <> (in-process)</>
                  ) : null}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {withheldScales.length > 0 && withheldReason ? (
          <p>
            <strong>Not shown:</strong> {withheldScales.join(", ")}. {withheldReason}
          </p>
        ) : null}
        {gaps.length > 0 ? (
          <ul className={styles.figurePoints}>
            {gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        ) : null}
        {conditions.length > 0 ? (
          <details className={styles.benchmarkBuilds}>
            <summary>Notes on this table</summary>
            <ul className={styles.figurePoints}>
              {conditions.map((condition) => (
                <li key={condition}>{condition}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </figcaption>
    </figure>
  );
}

export function EditorialLinkSection({ eyebrow, title, links }: EditorialLinkSectionProps) {
  return (
    <section className={styles.linkSection}>
      <div className={styles.lead}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={styles.title}>{title}</h2>
      </div>
      <div className={styles.linkList}>
        {links.map((link) => {
          const actionLabel = link.actionLabel ?? "Open";

          if (link.href.startsWith("/")) {
            return (
              <Link className={styles.linkRow} href={link.href} key={`${link.href}-${actionLabel}`}>
                <span>{link.content}</span>
                <span className={styles.linkAction}>{actionLabel}</span>
              </Link>
            );
          }

          return (
            <a
              className={styles.linkRow}
              href={link.href}
              key={`${link.href}-${actionLabel}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{link.content}</span>
              <span className={styles.linkAction}>{actionLabel}</span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

/**
 * The conditions that hold for every table on the page, rendered once in the
 * setup section. Same list style as a table's own conditions so a reader
 * meets one shape.
 */
export function EditorialConditions({ conditions }: { conditions: string[] }) {
  if (conditions.length === 0) {
    return null;
  }
  return (
    <ul className={styles.conditionList}>
      {conditions.map((condition) => (
        <li key={condition}>{condition}</li>
      ))}
    </ul>
  );
}

/**
 * The page's statement of itself, above the tables: the stamp line, then the status sentences. Both are written
 * by the export from one data file in the benchmark tooling, so the page cannot say a release its rows are not.
 */
export function EditorialStatus({ status }: { status?: BenchmarkStatus }) {
  if (!status) {
    return null;
  }
  return (
    <>
      <p className={styles.pageStamp}>{status.stamp}</p>
      {status.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  );
}

/**
 * What a skeleton publish waives and what it cannot draw (DECISIONS #86).
 *
 * Both lists used to sit in the banner at the top of the preview page, which
 * made the first thing a reader met a wall of text. They belong in the setup
 * section, beside the protocol they are exceptions to, where a reader who
 * wants them will look. The banner keeps the warning; this keeps the detail.
 *
 * It renders nothing at all when the payload is not a skeleton, so the first
 * real stage removes it by overwriting the payload rather than by
 * anyone remembering to delete a paragraph.
 */
export function EditorialSkeletonNotes({ dataset }: { dataset: BenchmarkDataset }) {
  if (!dataset.skeleton) {
    return null;
  }
  const waived = dataset.gates_waived ?? [];
  const absent = Object.entries(dataset.skeleton_absent_tables ?? {});
  if (waived.length === 0 && absent.length === 0) {
    return null;
  }
  return (
    <>
      {waived.length > 0 ? (
        <>
          <p>Waived for this page, because they describe the bench machine rather than the comparison:</p>
          <EditorialConditions conditions={waived} />
        </>
      ) : null}
      {absent.length > 0 ? (
        <>
          <p>On the real page, and not here, because a laptop cannot produce them:</p>
          <EditorialConditions conditions={absent.map(([id, why]) => `${id}: ${why}`)} />
        </>
      ) : null}
    </>
  );
}
