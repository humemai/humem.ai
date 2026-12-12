import { DBBENCH_INDEXABLE, DBBENCH_LISTED } from "../dbbench/config";
import { projectIdForPath, projectPath, projectSections, type Section } from "./sections";
import type { Project } from "./types";
import {
  arcadeDb,
  arcadeDbPython,
  arcadeDbPythonSoftware,
  arcadeDbSoftware,
  auditReadyMemory,
  auditReadyMemoryResearch,
  coLearning,
  dbbench,
  explicitMemory,
  humanLikeMemorySystems,
  humemdb,
  humemdbSoftware,
  kgMemoryTransfer,
  roomkgBaselines,
  roomkgMetaPolicies,
  tiervec,
  tiervecSoftware,
} from "./items";

const allProjects: Project[] = [
  arcadeDb,
  arcadeDbPython,
  arcadeDbPythonSoftware,
  arcadeDbSoftware,
  auditReadyMemory,
  auditReadyMemoryResearch,
  coLearning,
  dbbench,
  explicitMemory,
  humanLikeMemorySystems,
  humemdb,
  humemdbSoftware,
  kgMemoryTransfer,
  roomkgBaselines,
  roomkgMetaPolicies,
  tiervec,
  tiervecSoftware,
];

// A project with no section is a bug, not a default: it would have no URL.
for (const project of allProjects) {
  if (!(project.slug in projectSections)) {
    throw new Error(`Project "${project.slug}" has no section in src/lib/projects/sections.ts`);
  }
}

// MMDBBench is standalone. It joins the lists (the section indexes and the home-page rail) when it is listed or
// indexable; the sitemap takes it only when indexable (src/app/sitemap.ts). The cards are in the order of
// projectSections, which is a hand-picked order.
export const projects: Project[] = Object.keys(projectSections)
  .map((slug) => allProjects.find((project) => project.slug === slug))
  .filter((project): project is Project => Boolean(project))
  .filter((project) => project.slug !== "mmdbbench" || DBBENCH_INDEXABLE || DBBENCH_LISTED);

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

/** The project whose canonical page is /<section>/<pathSlug>. */
export function getProjectByPath(section: Section, pathSlug: string) {
  const id = projectIdForPath(section, pathSlug);
  return id ? getProject(id) : undefined;
}

export type SectionEntry = {
  project: Project;
  summary: string;
  href: string;
};

/** The cards of one section: its own projects first, then the cross-listed ones from the other section. */
export function getSectionEntries(section: Section): SectionEntry[] {
  const own = projects
    .filter((project) => projectSections[project.slug as keyof typeof projectSections] === section)
    .map((project) => ({ project, summary: project.summary, href: projectPath(project.slug) }));
  const crossListed = projects.flatMap((project) => {
    const cross = project.crossListing;
    if (cross?.section !== section) return [];
    return [
      {
        project,
        summary: cross.summary,
        href: `${projectPath(project.slug)}${cross.anchor ? `#${cross.anchor}` : ""}`,
      },
    ];
  });
  return [...own, ...crossListed];
}

export function getProjectsInSection(section: Section) {
  return projects.filter((project) => projectSections[project.slug as keyof typeof projectSections] === section);
}
