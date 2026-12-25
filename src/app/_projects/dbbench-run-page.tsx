import Link from "next/link";
import { EditorialProjectPage } from "@/app/_projects/editorial-project-page";
import type { DbbenchPageModel } from "@/lib/dbbench/runs";
import { dbbench } from "@/lib/projects/items/dbbench";

// One run of MMDBBench: the project's own text (summary, links) around the sections of the run's page model.
// With no model (no run is published) the project's own sections show.
export function DbbenchRunPage({ model }: { model?: DbbenchPageModel }) {
  if (!model) return <EditorialProjectPage project={dbbench} />;
  const project = { ...dbbench, editorialPage: { ...dbbench.editorialPage, sections: model.sections } };
  const banner =
    model.banner || model.earlier_runs.length > 0 || model.newer_run ? (
      <>
        {model.banner ? <p>{model.banner}</p> : null}
        {model.newer_run ? (
          <p>
            <Link href="/research/mmdbbench">Latest run: {model.newer_run}</Link>
          </p>
        ) : null}
        {model.earlier_runs.length > 0 ? (
          <p>
            Earlier runs:{" "}
            {model.earlier_runs.map((run, index) => (
              <span key={run}>
                {index > 0 ? ", " : ""}
                <Link href={`/research/mmdbbench/${run}`}>{run}</Link>
              </span>
            ))}
          </p>
        ) : null}
      </>
    ) : undefined;
  return <EditorialProjectPage project={project} dataset={model.dataset} banner={banner} />;
}
