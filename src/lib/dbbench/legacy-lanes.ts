// The lane names MMDBBench had until run 26.12 was rebuilt, and the section of the page each one answers 308 to (next.config.ts,
// scripts/legacy-urls.json). They are linked from GitHub posts, so they stay for good. "tables" was the lane of tables and documents,
// "graphs" the lane of graph queries: both now begin at their transactional section.
export const dbbenchLegacyLanes: Record<string, string> = {
  tables: "table-oltp",
  graphs: "graph-oltp",
  vectors: "vector",
  "time-series": "time-series",
  "cross-model": "cross-model",
  lifecycle: "lifecycle",
};
