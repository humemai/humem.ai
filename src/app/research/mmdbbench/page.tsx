import type { Metadata } from "next";
import { DbbenchRunPage } from "@/app/_projects/dbbench-run-page";
import { dbbenchRobots } from "@/lib/dbbench/config";
import { loadLatestDbbenchRun } from "@/lib/dbbench/runs";
import { dbbench } from "@/lib/projects/items/dbbench";

// The latest run of MMDBBench (humemai/mmdbbench#254). Hidden (noindex) until DBBENCH_INDEXABLE is flipped.
export const metadata: Metadata = {
  title: "MMDBBench",
  description: dbbench.summary,
  robots: dbbenchRobots,
  openGraph: dbbench.image ? { images: [{ url: dbbench.image.src, alt: dbbench.image.alt }] } : undefined,
  twitter: dbbench.image ? { card: "summary_large_image", images: [dbbench.image.src] } : undefined,
};

export default function DbbenchPage() {
  return <DbbenchRunPage model={loadLatestDbbenchRun()} />;
}
