# Percy portal: build brief for Claude Code (16 Dec 2026)

Read this whole file before changing anything. It replaces the workforce sections of `CLAUDE.md`.

## 1. What changed

The old system is retired: OpenClaw, the six agents (Chief, Scout, Hunter, Fixer, Muse, Scribe), the bridge and the Supabase "workforce" tables. Nothing writes to those tables any more.

Percy is now one agent (Hermes Agent) on a private VPS. He is Khizr's planner: he keeps goals, task lists, a week plan and a diary, sends a morning brief, and prepares work such as outreach research. Everything he produces is a plain file in the private GitHub repo `khizrmalikk/persept-percy`, pushed every five minutes.

**The portal is a read-only window onto that repo.** It never connects to the VPS. Version one has no chat, no writes and no approvals. Khizr talks to Percy on Telegram; the portal shows the results.

## 2. Step 0: set up

1. Create branch `percy-portal` from `development`.
2. In `CLAUDE.md`, replace the sections "What the workforce is", "Architecture (do not break)", "Priorities and taste" and "Things to leave alone unless asked" with a short summary of sections 1, 4 and 7 of this file. Keep the first paragraph about the marketing site, fonts and design tokens.
3. Copy style for the portal: correct grammar and normal capitalisation. Short, plain sentences. No emojis. (The old rule of lowercase copy no longer applies.)

## 3. Step 1: remove the old dashboard (one commit, before building anything)

Delete:
- `src/app/dashboard/**` (everything: `_components`, `_data`, `os.css`, sub-routes)
- `src/app/os/`
- `src/app/api/os/`, `src/app/api/workforce/`, `src/app/api/fixes/`
- `src/components/percy/` (after the login change below)
- Everything in `src/lib/workforce/` **except** `auth-actions.ts` and `proposals.ts` (plus any type file `proposals.ts` imports)
- `docs/workforce-dashboard.md`, `docs/chief-dashboard-guide.md`, `docs/redesign-workspaces-handoff.md`

Keep and do not change behaviour:
- `src/proxy.ts` (remove `/os/:path*` from the matcher; keep `/dashboard/:path*` and `/login`)
- `src/lib/supabase/server.ts` (`supabaseAuth`, `currentUser`, `allowedEmails`; `supabaseAdmin` is still used by the proposal page)
- `src/app/p/[token]/**` (public proposal pages) and `src/lib/workforce/proposals.ts`
- All marketing pages

Login changes (`src/app/login/`):
- `LoginView.tsx` imports `Persona` from the old dashboard, and `page.tsx` reads a "working agents" count from Supabase. Remove both. Use `PerseptMark` in place of the avatar. Keep the email and password form, the error, sent and next handling, and the reset page exactly as they work now.
- Move `src/lib/workforce/auth-actions.ts` to `src/lib/auth-actions.ts` and update the imports.

`src/app/api/errors/route.ts`: check what calls it. If only the old dashboard did, delete it and its env var.

Dependencies: these are imported only by the code being deleted. Confirm with a search, then remove them from `package.json`: `@elevenlabs/client`, `@elevenlabs/react`, `three`, `@react-three/fiber`, `@react-three/drei`, `react-force-graph-3d`, `mammoth`, `pdf-parse`, `diff`, `@types/three`, `@types/diff`. Remove `serverExternalPackages` from `next.config.ts`. Keep `framer-motion` (the marketing pages use it).

Env: in `.env.example`, remove the `ELEVENLABS_*` and `BRIDGE_CALL_*` entries and their comments, and add the `PERCY_*` variables from section 4. Keep `DASHBOARD_AUTH_BYPASS` (the dev-only sign-in bypass) as it is.

Finish the step with `npm run lint` and `npm run build` passing.

## 4. Step 2: data layer (`src/lib/percy/`)

Environment variables (server only unless marked):

| Variable | Value |
|---|---|
| `PERCY_REPO` | `khizrmalikk/persept-percy` |
| `PERCY_BRANCH` | `main` |
| `PERCY_GITHUB_TOKEN` | Fine-grained token, this repo only, Contents: read-only |
| `PERCY_WEBAPP_URL` | Percy's Hermes web app address on Tailscale (shown as a link) |
| `NEXT_PUBLIC_PERCY_TELEGRAM_URL` | `https://t.me/<bot username>` |

`github.ts`
- Use `fetch` against the GitHub REST API with `Authorization: Bearer`. No new SDK.
- `getTree()`: one call to `/repos/{repo}/git/trees/{branch}?recursive=1` for every path.
- `getFile(path)`: contents API with `Accept: application/vnd.github.raw+json`. Return `null` on 404.
- `listCommits(limit)`: `/commits?per_page=…`, with each commit's message, time and changed files (fetch file lists only for the commits shown).
- Cache with `next: { revalidate: 60, tags: ["percy"] }`. Add a server action `refreshPercy()` that checks the signed-in user is allowed, then calls `revalidateTag("percy")`.
- The token must never reach the client. No `NEXT_PUBLIC_` prefix, no links to `raw.githubusercontent.com`.

`parse.ts`
- Tolerant task parser. Sections are `## ` headings. A task line is `- [ ] YYYY-MM-DD · task · goal` or `- [x] …`. The date and goal are optional. Anything that does not match is kept as plain text.
- Never throw on unexpected content. A missing or empty file is a normal state.

Dates: treat "today" as the date in `Asia/Dubai`.

## 5. The file contract (what Percy writes)

| Path in `persept-percy` | Content |
|---|---|
| `briefs/YYYY-MM-DD.md` | That morning's brief, as sent on Telegram |
| `tasks/khizr.md` | Sections: `## Needle movers`, `## Waiting on you`, `## Admin` |
| `tasks/percy.md` | Percy's own tasks, same line format |
| `tasks/week.md` | The week plan. First heading is "Proposed" or "Agreed" |
| `brain/goals.md` | Khizr's goals, in numbered sections |
| `brain/ideas.md` | Ideas and possible ventures |
| `diary/YYYY-MM-DD.md` | End-of-day entry |
| `outreach/**`, `content/**`, `dev/**`, `designs/**`, `docs/**` | Work products, mostly Markdown. `designs/` can hold images and HTML exports |
| `percy/SOUL.md` | Percy's identity and rules |
| `percy/skills/<name>/SKILL.md` | His skills (YAML front matter with `name` and `description`, then steps) |
| `percy/jobs.json` | His scheduled jobs (name, schedule, model, skills) |

Percy edits these freely, so formats will drift. Parse only the task files. Render everything else as Markdown.

## 6. Step 3: screens

All routes live under `/dashboard` and are server components. Keep the existing gate: `proxy.ts` for sign-in, and `currentUser().allowed` checked in the dashboard layout.

Shell: a left navigation rail on desktop and a bottom tab bar below 768px. This will be used on a phone as much as on a laptop. Light theme using the site tokens in `src/app/design-system.css` (`--paper`, `--ink`, `--ink-soft`, `--line`, `--accent`, `--radius-*`). No dark OS theme, no 3D, no boot or lock screens. The header shows "Updated N minutes ago" (time of the latest commit) and a Refresh button.

| Route | Shows |
|---|---|
| `/dashboard` (Today) | Today's brief (`briefs/<today>.md`, otherwise the most recent, labelled with its date). Then from `tasks/khizr.md`: Needle movers, Waiting on you, Admin, as checklists (read-only). Then Percy's open tasks. Then the latest diary entry. |
| `/dashboard/week` | `tasks/week.md` rendered, with a badge for Proposed or Agreed. Below it, `brain/goals.md` rendered section by section. |
| `/dashboard/spaces` | Cards for Outreach, Content, Development, Design, Documents, Ideas, each with a file count and last-changed time. |
| `/dashboard/spaces/[space]/[...path]` | Folder listing, or the file rendered. Markdown as text. Images inline. HTML design exports in a sandboxed iframe. |
| `/dashboard/activity` | Diary entries newest first. Then recent commits: time, message, files changed. Hide commits whose message starts with `sync` and that only touch `percy/`. |
| `/dashboard/percy` | "What Percy can do": his skills (name and description, expandable to the steps), scheduled jobs from `percy/jobs.json`, his identity file, and two links: Message Percy on Telegram, and Open Percy's web app. |

Markdown: move `src/app/p/[token]/Markdown.tsx` to `src/components/ui/Markdown.tsx`, keep the proposal page working, and extend it to cover numbered lists, task checkboxes, inline code, code blocks, tables, block quotes and horizontal rules. Keep it free of `dangerouslySetInnerHTML`.

Files from the repo (images, HTML): serve them through a route handler under `/dashboard/file/[...path]` that checks the allowlist and streams from GitHub. For HTML, set a restrictive Content-Security-Policy and embed with `sandbox="allow-scripts"` (no `allow-same-origin`).

Every screen needs an empty state that says what will appear and where it comes from, for example "No week plan yet. Percy writes one on Sunday at 18:00."

## 7. Rules

- Read-only. No writes to GitHub, no calls to the VPS, no Supabase table reads apart from sign-in and the proposal page.
- No new state library, component framework, 3D or animation work. `framer-motion` is already there if a transition is needed.
- Small commits, one per step, each leaving lint and build passing.
- If something in this brief conflicts with what you find in the code, stop and say so instead of guessing.

## 8. Done when

1. `npm run lint` and `npm run build` pass.
2. Signed out, `/dashboard` redirects to `/login`. Signed in with an allowed email, every route above renders from the live repo.
3. With `PERCY_GITHUB_TOKEN` unset, every screen shows a clear "not connected" message and nothing crashes.
4. Today matches this morning's Telegram brief and the current `tasks/khizr.md`.
5. The layout works at 390px wide.
6. Searching the built client bundle finds no GitHub token.

## 9. Not in version one

Chat with Percy, ticking tasks from the portal, approvals, voice, live updates, the avatar. These come after version one is in daily use.
