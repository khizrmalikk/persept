// The Spaces grid and the /dashboard/spaces/[space]/[...path] route both read this
// map. Pure config (no secrets, no github import) so it's safe in client or server
// code. Each space is either a folder of work products or a single file (Ideas).

export type Space = {
  key: string; // URL segment: /dashboard/spaces/<key>
  label: string;
  root: string; // path in Percy's repo
  kind: "dir" | "file";
  blurb: string; // empty-state hint: what lands here
};

export const SPACES: Space[] = [
  {
    key: "outreach",
    label: "Outreach",
    root: "outreach",
    kind: "dir",
    blurb: "Outreach research and email drafts Percy prepares.",
  },
  {
    key: "content",
    label: "Content",
    root: "content",
    kind: "dir",
    blurb: "Draft posts and content Percy writes.",
  },
  {
    key: "dev",
    label: "Development",
    root: "dev",
    kind: "dir",
    blurb: "Notes and write-ups from Percy's read-only dev work.",
  },
  {
    key: "design",
    label: "Design",
    root: "designs",
    kind: "dir",
    blurb: "Design explorations, images and HTML mock-ups.",
  },
  {
    key: "docs",
    label: "Documents",
    root: "docs",
    kind: "dir",
    blurb: "Reference documents Percy keeps.",
  },
  {
    key: "ideas",
    label: "Ideas",
    root: "brain/ideas.md",
    kind: "file",
    blurb: "Ideas and possible ventures (brain/ideas.md).",
  },
];

export function spaceByKey(key: string): Space | undefined {
  return SPACES.find((s) => s.key === key);
}

// Join a space's root with the sub-path segments from the catch-all route.
export function resolveSpacePath(space: Space, segments: string[]): string {
  if (space.kind === "file") return space.root;
  return [space.root, ...segments].join("/");
}

// Top-level repo folders the /dashboard/file route is allowed to stream. Keeps the
// route from being a general proxy for arbitrary paths.
export const SERVABLE_ROOTS = [
  "outreach",
  "content",
  "dev",
  "designs",
  "docs",
  "brain",
  "briefs",
  "diary",
  "tasks",
  "percy",
];

export function isServablePath(path: string): boolean {
  if (path.includes("..") || path.startsWith("/")) return false;
  const root = path.split("/")[0];
  return SERVABLE_ROOTS.includes(root);
}
