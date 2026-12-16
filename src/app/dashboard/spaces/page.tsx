import Link from "next/link";
import { timeAgo } from "@/lib/percy/dates";
import { getTree, latestCommitDate, percyConfigured } from "@/lib/percy/github";
import { SPACES } from "@/lib/percy/spaces";
import { NotConnected } from "../_components/States";

export const dynamic = "force-dynamic";

// Spaces: a card per work area (Outreach, Content, Development, Design, Documents,
// Ideas) with its file count and when it last changed.

export default async function SpacesPage() {
  if (!percyConfigured()) {
    return <NotConnected what="Percy’s work spaces" />;
  }

  const tree = await getTree();
  const cards = await Promise.all(
    SPACES.map(async (space) => {
      let count = 0;
      let exists = false;
      if (space.kind === "file") {
        exists = tree.some((e) => e.type === "blob" && e.path === space.root);
        count = exists ? 1 : 0;
      } else {
        const prefix = `${space.root}/`;
        count = tree.filter(
          (e) => e.type === "blob" && e.path.startsWith(prefix),
        ).length;
        exists = count > 0;
      }
      const updated = exists ? await latestCommitDate(space.root) : null;
      return { space, count, updated };
    }),
  );

  return (
    <div className="percy-page">
      <div className="percy-spaces-grid">
        {cards.map(({ space, count, updated }) => (
          <Link
            key={space.key}
            href={`/dashboard/spaces/${space.key}`}
            className="percy-space-card"
          >
            <h2>{space.label}</h2>
            <p className="percy-space-meta">
              {count === 0
                ? "empty"
                : `${count} ${count === 1 ? "file" : "files"}`}
              {updated ? ` · updated ${timeAgo(updated)}` : ""}
            </p>
            <p className="percy-space-blurb">{space.blurb}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
