# persept.ai — project notes for Claude Code

Marketing site for Persept (a Dubai software studio) plus, under `/dashboard`, a read-only
portal onto Percy, the owner's planning agent. Next 16 App Router, `src/` layout, Tailwind v4,
Biome for lint/format (`npm run lint`, `npm run format`). Fonts: Neue Haas (sans), Geist Mono.
Design tokens live in `src/app/design-system.css` and are documented in `DESIGN-SYSTEM.md`;
use them (`--paper`, `--ink`, `--ink-soft`, `--line`, `--accent`, `--radius-*`) rather than new colours.

## What Percy is (context for any dashboard work)

The old "AI workforce" is retired: OpenClaw, the six agents (Chief, Scout, Hunter, Fixer, Muse,
Scribe), the VPS bridge and the Supabase "workforce" tables. Nothing writes to those tables now.

Percy is one agent (Hermes Agent) on a private VPS. He is Khizr's planner: he keeps goals, task
lists, a week plan and a diary, sends a morning brief, and prepares work such as outreach
research. Everything he produces is a plain file in the private GitHub repo
`khizrmalikk/persept-percy`, pushed every five minutes. Khizr talks to Percy on Telegram.

**The portal under `/dashboard` is a read-only window onto that repo.** It never connects to the
VPS. Version one has no chat, no writes and no approvals — it just shows what Percy produced.

## Architecture

```
Percy (Hermes) on VPS  →  pushes files  →  GitHub repo khizrmalikk/persept-percy  →  this portal (read-only)
```

- Data layer lives in `src/lib/percy/`. `github.ts` reads the repo over the GitHub REST API with
  `fetch` and `Authorization: Bearer` (no SDK): `getTree()` (one recursive tree call), `getFile()`
  (raw contents, `null` on 404), `listCommits()`. Responses are cached with
  `next: { revalidate: 60, tags: ["percy"] }`; a `refreshPercy()` server action checks the
  signed-in user is allowed, then `revalidateTag("percy")`.
- `parse.ts` is a tolerant task parser (`## ` sections; task lines `- [ ] YYYY-MM-DD · task · goal`
  with date and goal optional; anything else kept as plain text). It never throws; a missing or
  empty file is a normal state. Treat "today" as the date in `Asia/Dubai`.
- `PERCY_GITHUB_TOKEN` is read-only and server-only. It must never reach the client — no
  `NEXT_PUBLIC_` prefix, no links to `raw.githubusercontent.com`. Repo images and HTML are
  streamed through an allowlisted route handler, not linked directly.
- Auth is unchanged: Supabase email + password with an allowlist. `src/proxy.ts` (Next 16 request
  gate) redirects signed-out visitors of `/dashboard/*` to `/login`; the dashboard layout also
  checks `currentUser().allowed`. `/login` must stay **outside** `src/app/dashboard/`.
- Screens under `/dashboard` are server components using the site's light design tokens (`--paper`,
  `--ink`, `--line`, `--accent`, `--radius-*`); no dark OS theme, no 3D. Full build brief lives in
  `docs/percy-portal-brief.md`.

## Env (never commit)

Sign-in (the **workforce** Supabase project, still used only for auth + the proposal page):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`,
`DASHBOARD_ALLOWED_EMAILS`, `NEXT_PUBLIC_SITE_URL`, `DASHBOARD_AUTH_BYPASS` (dev-only gate skip).

Percy portal: `PERCY_REPO` (`khizrmalikk/persept-percy`), `PERCY_BRANCH` (`main`),
`PERCY_GITHUB_TOKEN` (fine-grained, this repo only, Contents: read-only), `PERCY_WEBAPP_URL`
(Hermes web app on Tailscale), `NEXT_PUBLIC_PERCY_TELEGRAM_URL` (`https://t.me/<bot>`).

## Rules and taste

- **Read-only.** No writes to GitHub, no calls to the VPS, no Supabase table reads apart from
  sign-in and the proposal page.
- No new state library, component framework, 3D or animation work. `framer-motion` is already
  there if a transition is needed.
- Copy on the portal uses correct grammar and normal capitalisation. Short, plain sentences. No
  emojis. (The old lowercase-copy rule no longer applies.)
- Small commits, one per step, each leaving `npm run lint` and `npm run build` passing.
- Every screen needs an empty state that says what will appear and where it comes from.
- If something in the build brief conflicts with what you find in the code, stop and say so
  instead of guessing.

## Things to leave alone unless asked

`src/proxy.ts`, `src/app/auth/`, `src/app/login/`, `src/lib/supabase/server.ts`,
`src/app/p/[token]/**` and `src/lib/workforce/proposals.ts` (public proposal pages), the marketing
pages under `src/app/(everything not dashboard)`, `package-lock.json` vs `pnpm-lock.yaml`
(both exist; npm is what has been used lately).
