import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth-actions";
import { refreshPercy } from "@/lib/percy/actions";
import { timeAgo } from "@/lib/percy/dates";
import { listCommits, percyConfigured } from "@/lib/percy/github";
import { currentUser } from "@/lib/supabase/server";
import { Nav } from "./_components/Nav";
import { RefreshButton } from "./_components/RefreshButton";
import "./dashboard.css";

// The Percy portal — a read-only window onto Percy's GitHub repo. Light theme using
// the site design tokens; a left nav rail on desktop, a bottom tab bar on phones.
// Same auth as before: proxy.ts redirects signed-out visitors, and we re-check the
// allowlist here.

export const viewport: Viewport = {
  themeColor: "#f5f1ea",
  colorScheme: "light",
};

export const metadata: Metadata = {
  title: "Percy",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, email, allowed } = await currentUser();
  const devAuthBypass =
    process.env.NODE_ENV !== "production" &&
    process.env.DASHBOARD_AUTH_BYPASS === "1";

  if (!devAuthBypass && user && !allowed) {
    return (
      <div className="percy percy-gate">
        <div>
          <p className="percy-gate-kicker">percy</p>
          <h1>not on the list</h1>
          <p className="percy-gate-note">
            {email} is signed in but not allowed here.
          </p>
          <form action={signOut}>
            <button type="submit" className="percy-btn">
              sign out
            </button>
          </form>
        </div>
      </div>
    );
  }
  if (!devAuthBypass && !user) redirect("/login?next=/dashboard");

  // Header "Updated N ago" uses the latest commit time (empty until connected).
  const connected = percyConfigured();
  const commits = connected ? await listCommits(1) : [];
  const updated = commits[0]?.date ? timeAgo(commits[0].date) : null;

  return (
    <div className="percy">
      <header className="percy-header">
        <div className="percy-header-brand">Percy</div>
        <div className="percy-header-right">
          <span className="percy-updated">
            {updated ? `Updated ${updated}` : "Not connected"}
          </span>
          <form action={refreshPercy}>
            <RefreshButton />
          </form>
        </div>
      </header>
      <Nav />
      <main className="percy-main">{children}</main>
    </div>
  );
}
