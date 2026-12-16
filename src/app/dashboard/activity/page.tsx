import { Markdown } from "@/components/ui/Markdown";
import { shortDate, timeAgo } from "@/lib/percy/dates";
import {
  type Commit,
  getFile,
  getTree,
  listCommits,
  percyConfigured,
} from "@/lib/percy/github";
import { Empty, NotConnected } from "../_components/States";

export const dynamic = "force-dynamic";

// Activity: diary entries newest first, then recent commits (time, message, files).
// Noise filter: hide "sync" commits that only touch percy/ (Percy's own bookkeeping).

function isNoise(c: Commit): boolean {
  const msg = c.message.trim().toLowerCase();
  return (
    msg.startsWith("sync") &&
    c.files.length > 0 &&
    c.files.every((f) => f.startsWith("percy/"))
  );
}

function firstLine(msg: string): string {
  return msg.split(/\r?\n/)[0] || msg;
}

export default async function ActivityPage() {
  if (!percyConfigured()) {
    return <NotConnected what="Percy’s diary and recent changes" />;
  }

  const tree = await getTree();
  const diaryPaths = tree
    .filter(
      (e) => e.type === "blob" && /^diary\/\d{4}-\d{2}-\d{2}\.md$/.test(e.path),
    )
    .map((e) => e.path)
    .sort()
    .reverse();
  const diaries = await Promise.all(
    diaryPaths.map(async (p) => ({
      date: p.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? "",
      md: await getFile(p),
    })),
  );

  const commits = (await listCommits(30)).filter((c) => !isNoise(c));

  return (
    <div className="percy-page">
      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Diary</h2>
        </div>
        {diaries.length ? (
          <div className="percy-diary">
            {diaries.map((d) => (
              <article key={d.date} className="percy-diary-entry">
                <h3 className="percy-diary-date">{shortDate(d.date)}</h3>
                {d.md ? (
                  <Markdown source={d.md} className="percy-md" />
                ) : (
                  <Empty line="Empty entry." />
                )}
              </article>
            ))}
          </div>
        ) : (
          <Empty line="No diary entries yet. Percy writes one at the end of each day to diary/." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Recent changes</h2>
        </div>
        {commits.length ? (
          <ul className="percy-commits">
            {commits.map((c) => (
              <li key={c.sha} className="percy-commit">
                <div className="percy-commit-head">
                  <span className="percy-commit-msg">
                    {firstLine(c.message)}
                  </span>
                  {c.date && (
                    <span className="percy-commit-time">{timeAgo(c.date)}</span>
                  )}
                </div>
                {c.files.length > 0 && (
                  <p className="percy-commit-files">
                    {c.files.slice(0, 6).join(", ")}
                    {c.files.length > 6 ? ` +${c.files.length - 6} more` : ""}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty line="No changes yet. Percy pushes to the repo every five minutes once he's working." />
        )}
      </section>
    </div>
  );
}
