import { Markdown } from "@/components/ui/Markdown";
import { getFile, percyConfigured } from "@/lib/percy/github";
import { Empty, NotConnected } from "../_components/States";

export const dynamic = "force-dynamic";

// Week: the week plan (tasks/week.md) with a Proposed/Agreed badge, then the goals
// (brain/goals.md) rendered section by section.

function weekStatus(md: string): "Proposed" | "Agreed" | null {
  const firstHeading = md
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => /^#{1,3}\s/.test(l));
  const hay = (firstHeading ?? md.slice(0, 160)).toLowerCase();
  if (hay.includes("agreed")) return "Agreed";
  if (hay.includes("proposed")) return "Proposed";
  return null;
}

export default async function WeekPage() {
  if (!percyConfigured()) {
    return <NotConnected what="The week plan and your goals" />;
  }

  const [weekMd, goalsMd] = await Promise.all([
    getFile("tasks/week.md"),
    getFile("brain/goals.md"),
  ]);
  const status = weekMd ? weekStatus(weekMd) : null;

  return (
    <div className="percy-page">
      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Week plan</h2>
          {status && (
            <span className={`percy-badge percy-badge-${status.toLowerCase()}`}>
              {status}
            </span>
          )}
        </div>
        {weekMd ? (
          <Markdown source={weekMd} className="percy-md" />
        ) : (
          <Empty line="No week plan yet. Percy writes one on Sunday at 18:00 to tasks/week.md." />
        )}
      </section>

      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Goals</h2>
        </div>
        {goalsMd ? (
          <Markdown source={goalsMd} className="percy-md" />
        ) : (
          <Empty line="No goals yet. Percy keeps your goals in brain/goals.md." />
        )}
      </section>
    </div>
  );
}
