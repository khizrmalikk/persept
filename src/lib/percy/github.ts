// Read-only window onto Percy's GitHub repo (khizrmalikk/persept-percy). Percy
// pushes plain files every five minutes; this module reads them over the GitHub
// REST API with `fetch` (no SDK). Everything here is SERVER-ONLY: it reads
// PERCY_GITHUB_TOKEN, which must never reach the client — so only import this from
// server components / route handlers, never from a "use client" file.
//
// Responses are cached with Next's fetch cache (revalidate 60s, tag "percy"); the
// Refresh button calls refreshPercy() in ./actions to bust the tag on demand.

const API = "https://api.github.com";

type Cfg = { repo: string; branch: string; token: string };

// Null when the portal isn't wired up yet (no token / no repo). Screens read this
// to show a "not connected" state instead of crashing.
function config(): Cfg | null {
  const repo = process.env.PERCY_REPO?.trim();
  const token = process.env.PERCY_GITHUB_TOKEN?.trim();
  const branch = process.env.PERCY_BRANCH?.trim() || "main";
  if (!repo || !token) return null;
  return { repo, branch, token };
}

export function percyConfigured(): boolean {
  return config() !== null;
}

function headers(token: string, accept: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

// All reads share one cache policy: 60s revalidate + the "percy" tag.
const cache: { next: { revalidate: number; tags: string[] } } = {
  next: { revalidate: 60, tags: ["percy"] },
};

export type TreeEntry = {
  path: string;
  type: "blob" | "tree";
  sha: string;
  size: number | null;
};

// One recursive tree call covers every path in the repo. `truncated` is logged but
// the (partial) list is still returned — far more entries than Percy will ever have.
export async function getTree(): Promise<TreeEntry[]> {
  const cfg = config();
  if (!cfg) return [];
  try {
    const res = await fetch(
      `${API}/repos/${cfg.repo}/git/trees/${encodeURIComponent(cfg.branch)}?recursive=1`,
      { headers: headers(cfg.token, "application/vnd.github+json"), ...cache },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      tree?: Array<{ path: string; type: string; sha: string; size?: number }>;
      truncated?: boolean;
    };
    if (data.truncated) console.warn("[percy] tree truncated by GitHub");
    return (data.tree ?? [])
      .filter((e) => e.type === "blob" || e.type === "tree")
      .map((e) => ({
        path: e.path,
        type: e.type as "blob" | "tree",
        sha: e.sha,
        size: typeof e.size === "number" ? e.size : null,
      }));
  } catch (err) {
    console.warn("[percy] getTree failed", err);
    return [];
  }
}

// Raw file contents as text. Returns null on 404 (a missing file is a normal
// state) or any error. Use the /dashboard/file route — not this — for binaries.
export async function getFile(path: string): Promise<string | null> {
  const cfg = config();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${API}/repos/${cfg.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(cfg.branch)}`,
      {
        headers: headers(cfg.token, "application/vnd.github.raw+json"),
        ...cache,
      },
    );
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return await res.text();
  } catch (err) {
    console.warn(`[percy] getFile(${path}) failed`, err);
    return null;
  }
}

export type Commit = {
  sha: string;
  message: string;
  date: string; // ISO 8601 (author date)
  author: string;
  files: string[]; // changed file paths
};

// Recent commits newest first, each with its changed-file list. GitHub's list
// endpoint omits files, so we fetch the detail per commit — only for the handful
// we actually show (`limit`), per the brief.
export async function listCommits(limit = 20): Promise<Commit[]> {
  const cfg = config();
  if (!cfg) return [];
  try {
    const res = await fetch(
      `${API}/repos/${cfg.repo}/commits?sha=${encodeURIComponent(cfg.branch)}&per_page=${limit}`,
      { headers: headers(cfg.token, "application/vnd.github+json"), ...cache },
    );
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{ sha: string }>;
    const shas = list.map((c) => c.sha).filter(Boolean);
    const detailed = await Promise.all(
      shas.map((sha) => commitDetail(cfg, sha)),
    );
    return detailed.filter((c): c is Commit => c !== null);
  } catch (err) {
    console.warn("[percy] listCommits failed", err);
    return [];
  }
}

// Most recent commit date (ISO) that touched a path (file or folder). One cheap
// call — the per-path commit list, newest first, limited to one. Null if none.
export async function latestCommitDate(path: string): Promise<string | null> {
  const cfg = config();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${API}/repos/${cfg.repo}/commits?sha=${encodeURIComponent(cfg.branch)}&path=${encodeURIComponent(path)}&per_page=1`,
      { headers: headers(cfg.token, "application/vnd.github+json"), ...cache },
    );
    if (!res.ok) return null;
    const list = (await res.json()) as Array<{
      commit?: { author?: { date?: string } };
    }>;
    return list[0]?.commit?.author?.date ?? null;
  } catch {
    return null;
  }
}

// Raw bytes of a file, for the /dashboard/file route (images, HTML exports). The
// content type is inferred from the extension — GitHub's raw media type returns
// the bytes but not always a useful Content-Type. Null on 404 / error.
export async function getRawBlob(
  path: string,
): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  const cfg = config();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${API}/repos/${cfg.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(cfg.branch)}`,
      {
        headers: headers(cfg.token, "application/vnd.github.raw+json"),
        ...cache,
      },
    );
    if (!res.ok) return null;
    return {
      bytes: await res.arrayBuffer(),
      contentType: contentTypeFor(path),
    };
  } catch {
    return null;
  }
}

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
  ico: "image/x-icon",
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  md: "text/plain; charset=utf-8",
  pdf: "application/pdf",
};

function contentTypeFor(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES[ext] ?? "application/octet-stream";
}

async function commitDetail(cfg: Cfg, sha: string): Promise<Commit | null> {
  try {
    const res = await fetch(`${API}/repos/${cfg.repo}/commits/${sha}`, {
      headers: headers(cfg.token, "application/vnd.github+json"),
      ...cache,
    });
    if (!res.ok) return null;
    const c = (await res.json()) as {
      sha: string;
      commit: { message: string; author?: { date?: string; name?: string } };
      author?: { login?: string } | null;
      files?: Array<{ filename: string }>;
    };
    return {
      sha: c.sha,
      message: c.commit.message ?? "",
      date: c.commit.author?.date ?? "",
      author: c.author?.login ?? c.commit.author?.name ?? "",
      files: (c.files ?? []).map((f) => f.filename),
    };
  } catch {
    return null;
  }
}
