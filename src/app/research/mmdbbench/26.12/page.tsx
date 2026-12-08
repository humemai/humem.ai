import type { Metadata } from "next";
import Link from "next/link";
import { dbbenchRobots } from "@/lib/dbbench/config";
import { loadDbbenchDataset } from "@/lib/dbbench/payload";
import { dbbenchProjectWithResults } from "@/lib/dbbench/results";
import { dbbench } from "@/lib/projects/items/dbbench";
import { EditorialProjectPage } from "../../../_projects/editorial-project-page";

// Run 26.12 of MMDBBench, frozen as measured (humemai/mmdbbench#254): the page and the payload as they were when the next design
// was written. Later runs get their own address, /research/mmdbbench/<run>. REMOVE WHEN: the run pages are built from a run's
// page model (the next change on this branch of work replaces this file).

export const metadata: Metadata = {
  title: "MMDBBench run 26.12",
  description: dbbench.summary,
  robots: dbbenchRobots,
};

export default function DbbenchRun2612() {
  const dataset = loadDbbenchDataset();
  return (
    <EditorialProjectPage
      project={dbbenchProjectWithResults(dbbench, dataset)}
      dataset={dataset}
      banner={
        <>
          This is run 26.12 as published. The next design of MMDBBench (lanes by the shape of the data, on pinned public datasets) is in
          progress and has no run yet. <Link href="/research/mmdbbench">Latest run</Link>.
        </>
      }
    />
  );
}
