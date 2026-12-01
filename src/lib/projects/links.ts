// What a project link points at, read from its target, and the word its hero button carries. The button rule is in
// humemai/design-system (README, "Buttons and links"). The renderer and scripts/check-hero-buttons.mjs both read this module,
// so it has no imports.

export type LinkKind = "paper" | "docs" | "repository" | "sibling" | "package" | "issues" | "other";

export function linkKind(href: string): LinkKind {
  // A project link inside the site is the sibling page.
  if (href.startsWith("/")) return "sibling";
  if (/^https:\/\/(arxiv\.org|doi\.org|proceedings\.scipy\.org)\//.test(href)) return "paper";
  if (/^https:\/\/docs\.(humem\.ai|arcadedb\.com)\//.test(href)) return "docs";
  // The repository itself: a file, folder or issue list inside it is not.
  if (/^https:\/\/github\.com\/[^/?#]+\/[^/?#]+\/?$/.test(href)) return "repository";
  if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\b/.test(href)) return "issues";
  if (/^https:\/\/(pypi\.org|central\.sonatype\.com|www\.npmjs\.com|crates\.io)\//.test(href)) return "package";
  return "other";
}

type Link = { label: string; href: string };

/** A hero button says the same word for the same kind of target; the list at the bottom keeps the link's own label. */
export function heroLabel(link: Link, links: Link[]): string {
  const kind = linkKind(link.href);
  if (kind === "paper") return "Read paper";
  if (kind === "docs") return "Read docs";
  // The news posts use the same words for these two destinations.
  if (kind === "sibling") return link.href.startsWith("/software/") ? "View software page" : "View research page";
  if (kind !== "repository") return link.label;
  // A page with two repositories names the one it means, from the "(...)" at the end of the link's label.
  const name = link.label.match(/\(([^)]+)\)$/)?.[1];
  const several = links.filter((other) => linkKind(other.href) === "repository").length > 1;
  return name && several ? `View GitHub (${name})` : "View GitHub";
}
