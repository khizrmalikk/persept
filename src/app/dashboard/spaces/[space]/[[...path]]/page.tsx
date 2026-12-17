import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/ui/Markdown";
import { getFile, getTree, percyConfigured } from "@/lib/percy/github";
import { resolveSpacePath, type Space, spaceByKey } from "@/lib/percy/spaces";
import { Empty, NotConnected } from "../../../_components/States";

export const dynamic = "force-dynamic";

const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const HTML = /\.html?$/i;
const MARKDOWN = /\.(md|markdown|txt)$/i;

type Child = { name: string; path: string; type: "tree" | "blob" };

function childrenOf(
  tree: { path: string; type: "blob" | "tree" }[],
  dir: string,
): Child[] {
  const prefix = dir ? `${dir}/` : "";
  const seen = new Set<string>();
  const out: Child[] = [];
  for (const e of tree) {
    if (prefix && !e.path.startsWith(prefix)) continue;
    const slash = e.path.lastIndexOf("/");
    const parent = slash === -1 ? "" : e.path.slice(0, slash);
    if (parent !== dir) continue;
    const name = slash === -1 ? e.path : e.path.slice(slash + 1);
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ name, path: e.path, type: e.type });
  }
  return out.sort((a, b) => {
    if (a.type !== b.type) return a.type === "tree" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function Crumbs({ space, segments }: { space: Space; segments: string[] }) {
  const acc: { label: string; href: string }[] = [
    { label: "Spaces", href: "/dashboard/spaces" },
    { label: space.label, href: `/dashboard/spaces/${space.key}` },
  ];
  let sub = "";
  for (const seg of segments) {
    sub = sub ? `${sub}/${seg}` : seg;
    acc.push({ label: seg, href: `/dashboard/spaces/${space.key}/${sub}` });
  }
  return (
    <nav className="percy-crumbs" aria-label="Breadcrumb">
      {acc.map((c, i) => (
        <span key={c.href}>
          {i > 0 && <span className="percy-crumb-sep">/</span>}
          {i < acc.length - 1 ? (
            <Link href={c.href}>{c.label}</Link>
          ) : (
            <span className="percy-crumb-current">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

async function FileView({ path }: { path: string }) {
  if (IMAGE.test(path)) {
    return (
      // biome-ignore lint/performance/noImgElement: repo image streamed through the file route, not a static asset
      <img
        className="percy-file-image"
        src={`/dashboard/file/${path}`}
        alt={path.split("/").pop() ?? path}
      />
    );
  }
  if (HTML.test(path)) {
    return (
      <iframe
        className="percy-file-frame"
        src={`/dashboard/file/${path}`}
        sandbox="allow-scripts"
        title={path.split("/").pop() ?? path}
      />
    );
  }
  const text = await getFile(path);
  if (text == null) {
    return <Empty line="This file is empty or could not be read." />;
  }
  if (MARKDOWN.test(path)) {
    return <Markdown source={text} className="percy-md" />;
  }
  return <pre className="percy-file-pre">{text}</pre>;
}

export default async function SpacePage({
  params,
}: {
  params: Promise<{ space: string; path?: string[] }>;
}) {
  const { space: key, path } = await params;
  const space = spaceByKey(key);
  if (!space) notFound();
  if (!percyConfigured()) {
    return <NotConnected what={`The ${space.label} space`} />;
  }

  const segments = (path ?? []).map(decodeURIComponent);
  const full = resolveSpacePath(space, segments);
  const tree = await getTree();

  const isFile =
    space.kind === "file" ||
    tree.some((e) => e.type === "blob" && e.path === full);

  return (
    <div className="percy-page">
      <Crumbs space={space} segments={segments} />
      {isFile ? (
        <section className="percy-card">
          <div className="percy-card-head">
            <h2>{full.split("/").pop()}</h2>
          </div>
          <FileView path={full} />
        </section>
      ) : (
        <Folder tree={tree} dir={full} space={space} blurb={space.blurb} />
      )}
    </div>
  );
}

function Folder({
  tree,
  dir,
  space,
  blurb,
}: {
  tree: { path: string; type: "blob" | "tree" }[];
  dir: string;
  space: Space;
  blurb: string;
}) {
  const items = childrenOf(tree, dir);
  if (!items.length) {
    return (
      <section className="percy-card">
        <Empty line={`Nothing here yet. ${blurb}`} />
      </section>
    );
  }
  return (
    <section className="percy-card">
      <ul className="percy-filelist">
        {items.map((c) => {
          const rel = c.path.slice(space.root.length + 1);
          return (
            <li key={c.path}>
              <Link
                href={`/dashboard/spaces/${space.key}/${rel}`}
                className="percy-fileitem"
              >
                <span className="percy-file-icon" aria-hidden="true">
                  {c.type === "tree" ? "▸" : "·"}
                </span>
                <span>{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
