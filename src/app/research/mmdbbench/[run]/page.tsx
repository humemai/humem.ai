import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DbbenchRunPage } from "@/app/_projects/dbbench-run-page";
import { dbbenchRobots } from "@/lib/dbbench/config";
import { dbbenchRunNames, loadDbbenchRun } from "@/lib/dbbench/runs";
import { dbbench } from "@/lib/projects/items/dbbench";

// One run of MMDBBench as published, at /research/mmdbbench/<YY.MM> (humemai/mmdbbench#254).
export const dynamicParams = false;

export function generateStaticParams() {
  return dbbenchRunNames().map((run) => ({ run }));
}

export async function generateMetadata({ params }: { params: Promise<{ run: string }> }): Promise<Metadata> {
  const { run } = await params;
  return { title: `MMDBBench run ${run}`, description: dbbench.summary, robots: dbbenchRobots };
}

export default async function DbbenchRun({ params }: { params: Promise<{ run: string }> }) {
  const { run } = await params;
  const model = loadDbbenchRun(run);
  if (!model) notFound();
  return <DbbenchRunPage model={model} />;
}
