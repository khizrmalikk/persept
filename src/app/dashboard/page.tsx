import { Markdown } from "@/components/ui/Markdown";
import { todayInDubai } from "@/lib/percy/dates";
import { getFile, getTree, percyConfigured } from "@/lib/percy/github";
import {
  findSection,
  type ParsedTasks,
  parseTasks,
  sectionTasks,
  type Task,
} from "@/lib/percy/parse";

export const dynamic = "force-dynamic";

// Today: this morning's brief, Khizr's task lists, Percy's open tasks and the
// latest diary entry — all read-only from the repo.

// Latest "YYYY-MM-DD.md" path under a folder (lexical sort == chronological).
function latestDated(paths: string[], folder: string): string | null {
  const re = new RegExp(`^${folder}/(\\d{4}-\\d{2}-\\d{2})\\.md$`);
  const dated = paths.filter((p) => re.test(p)).sort();
  return dated.at(-1) ?? null;
}

function allOpenTasks(parsed: ParsedTasks): Task[] {
  const all = [
    ...sectionTasks({ heading: "", blocks: parsed.preamble }),
    ...parsed.sections.flatMap((s) => sectionTasks(s)),
  ];
  return all.filter((t) => !t.done);
}

function dateOf(path: string | null): string | null {
  return path?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
}

export default async function TodayPage() {
  if (!percyConfigured()) {
    return (
      <NotConnected what="Today’s brief, your task lists and Percy’s diary" />
    );
  }

  const today = todayInDubai();
  const tree = await getTree();
  const paths = tree.map((e) => e.path);

  // Brief: today's if it exists, else the most recent, labelled with its date.
  const todayBrief = `briefs/${today}.md`;
  const briefPath = paths.includes(todayBrief)
    ? todayBrief
    : latestDated(paths, "briefs");
  const briefDate = dateOf(briefPath);
  const briefIsToday = briefDate === today;

  // Latest diary entry (today's if present, else most recent).
  const todayDiary = `diary/${today}.md`;
  const diaryPath = paths.includes(todayDiary)
    ? todayDiary
    : latestDated(paths, "diary");
  const diaryDate = dateOf(diaryPath);

  const [briefMd, khizrMd, percyMd, diaryMd] = await Promise.all([
    briefPath ? getFile(briefPath) : Promise.resolve(null),
    getFile("tasks/khizr.md"),
    getFile("tasks/percy.md"),
    diaryPath ? getFile(diaryPath) : Promise.resolve(null),
  ]);

  const khizr = parseTasks(khizrMd);
  const needle = sectionTasks(findSection(khizr, "Needle movers"));
  const waiting = sectionTasks(findSection(khizr, "Waiting on you"));
  const admin = sectionTasks(findSection(khizr, "Admin"));
  const percyOpen = allOpenTasks(parseTasks(percyMd));

  return (
    <div className="percy-page percy-today">
      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Brief</h2>
          {briefDate && (
            <span className="percy-badge">
              {briefIsToday ? "this morning" : fmtDate(briefDate)}
            </span>
          )}
        </div>
        {briefMd ? (
          <Markdown source={briefMd} className="percy-md" />
        ) : (
          <Empty line="No brief yet. Percy sends one each morning on Telegram and saves it to briefs/." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Your list</h2>
        </div>
        {needle.length || waiting.length || admin.length ? (
          <div className="percy-lists">
            <Checklist title="Needle movers" tasks={needle} />
            <Checklist title="Waiting on you" tasks={waiting} />
            <Checklist title="Admin" tasks={admin} />
          </div>
        ) : (
          <Empty line="No tasks yet. Percy keeps your list in tasks/khizr.md." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Percy is working on</h2>
        </div>
        {percyOpen.length ? (
          <Checklist tasks={percyOpen} />
        ) : (
          <Empty line="Nothing open. Percy’s own tasks live in tasks/percy.md." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Diary</h2>
          {diaryDate && (
            <span className="percy-badge">{fmtDate(diaryDate)}</span>
          )}
        </div>
        {diaryMd ? (
          <Markdown source={diaryMd} className="percy-md" />
        ) : (
          <Empty line="No diary entry yet. Percy writes one at the end of each day to diary/." />
        )}
      </section>
    </div>
  );
}

function Checklist({ title, tasks }: { title?: string; tasks: Task[] }) {
  if (!tasks.length) {
    return (
      <div className="percy-list">
        {title && <h3>{title}</h3>}
        <p className="percy-list-empty">nothing here</p>
      </div>
    );
  }
  return (
    <div className="percy-list">
      {title && <h3>{title}</h3>}
      <ul className="percy-checklist">
        {tasks.map((t, i) => (
          <li
            key={`${t.raw}-${i}`}
            className={`percy-check${t.done ? " is-done" : ""}`}
          >
            <input type="checkbox" checked={t.done} disabled readOnly />
            <span className="percy-check-text">
              {t.text || "(untitled)"}
              {(t.date || t.goal) && (
                <span className="percy-check-meta">
                  {t.date && <span className="percy-check-date">{t.date}</span>}
                  {t.goal && <span className="percy-check-goal">{t.goal}</span>}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Empty({ line }: { line: string }) {
  return <p className="percy-empty">{line}</p>;
}

function NotConnected({ what }: { what: string }) {
  return (
    <div className="percy-page">
      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Not connected</h2>
        </div>
        <p className="percy-empty">
          {what} will appear here once the portal is connected to Percy’s repo.
          Set PERCY_GITHUB_TOKEN (and PERCY_REPO) to switch it on.
        </p>
      </section>
    </div>
  );
}

// "2026-12-16" → "16 Dec" for a compact badge.
function fmtDate(iso: string): string {
  const [, m, d] = iso.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const mi = Number(m) - 1;
  if (mi < 0 || mi > 11) return iso;
  return `${Number(d)} ${months[mi]}`;
}
