import { Markdown } from "@/components/ui/Markdown";
import { getFile, getTree, percyConfigured } from "@/lib/percy/github";
import { parseFrontmatter } from "@/lib/percy/parse";
import { Empty, NotConnected } from "../_components/States";

export const dynamic = "force-dynamic";

// Percy: what he can do. His skills (name + description, expand for the steps), his
// scheduled jobs, his identity file, and links to talk to him.

type Job = {
  name?: string;
  schedule?: unknown; // string, or { display|expr|kind } — Percy's format varies
  schedule_display?: string;
  model?: string;
  skills?: string[] | string;
};

// Pull a readable schedule out of whatever shape Percy wrote (a cron string, a
// schedule_display, or a { display/expr } object).
function scheduleText(j: Job): string {
  if (typeof j.schedule_display === "string") return j.schedule_display;
  if (typeof j.schedule === "string") return j.schedule;
  if (j.schedule && typeof j.schedule === "object") {
    const s = j.schedule as Record<string, unknown>;
    return String(s.display ?? s.expr ?? "");
  }
  return "";
}

function parseJobs(json: string | null): Job[] {
  if (!json) return [];
  try {
    const data = JSON.parse(json);
    const list = Array.isArray(data) ? data : (data?.jobs ?? []);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export default async function PercyPage() {
  if (!percyConfigured()) {
    return <NotConnected what="What Percy can do" />;
  }

  const tree = await getTree();
  const skillPaths = tree
    .filter(
      (e) =>
        e.type === "blob" && /^percy\/skills\/[^/]+\/SKILL\.md$/.test(e.path),
    )
    .map((e) => e.path)
    .sort();

  const [skillFiles, jobsJson, soul] = await Promise.all([
    Promise.all(skillPaths.map((p) => getFile(p))),
    getFile("percy/jobs.json"),
    getFile("percy/SOUL.md"),
  ]);

  const skills = skillPaths.map((p, i) => {
    const { data, body } = parseFrontmatter(skillFiles[i]);
    const folder = p.split("/")[2];
    return {
      key: p,
      name: data.name || folder,
      description: data.description || "",
      steps: body,
    };
  });

  const jobs = parseJobs(jobsJson);

  const telegram = process.env.NEXT_PUBLIC_PERCY_TELEGRAM_URL;
  const webapp = process.env.PERCY_WEBAPP_URL;

  return (
    <div className="percy-page">
      {(telegram || webapp) && (
        <div className="percy-links">
          {telegram && (
            <a
              className="percy-btn percy-refresh"
              href={telegram}
              target="_blank"
              rel="noreferrer noopener"
            >
              Message Percy on Telegram
            </a>
          )}
          {webapp && (
            <a
              className="percy-btn"
              href={webapp}
              target="_blank"
              rel="noreferrer noopener"
            >
              Open Percy’s web app
            </a>
          )}
        </div>
      )}

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Skills</h2>
        </div>
        {skills.length ? (
          <div className="percy-skills">
            {skills.map((s) => (
              <details key={s.key} className="percy-skill">
                <summary>
                  <span className="percy-skill-name">{s.name}</span>
                  {s.description && (
                    <span className="percy-skill-desc">{s.description}</span>
                  )}
                </summary>
                {s.steps.trim() ? (
                  <Markdown source={s.steps} className="percy-md" />
                ) : (
                  <Empty line="No steps written for this skill." />
                )}
              </details>
            ))}
          </div>
        ) : (
          <Empty line="No skills yet. Percy keeps them in percy/skills/<name>/SKILL.md." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Scheduled jobs</h2>
        </div>
        {jobs.length ? (
          <ul className="percy-jobs">
            {jobs.map((j, i) => (
              <li key={`${j.name ?? "job"}-${i}`} className="percy-job">
                <span className="percy-job-name">{j.name ?? "(unnamed)"}</span>
                <span className="percy-job-meta">
                  {[
                    scheduleText(j),
                    j.model,
                    Array.isArray(j.skills) ? j.skills.join(", ") : j.skills,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty line="No scheduled jobs yet. Percy lists them in percy/jobs.json." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Identity</h2>
        </div>
        {soul ? (
          <Markdown source={soul} className="percy-md" />
        ) : (
          <Empty line="No identity file yet. Percy keeps it in percy/SOUL.md." />
        )}
      </section>
    </div>
  );
}
