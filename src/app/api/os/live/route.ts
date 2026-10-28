import { type NextRequest, NextResponse } from "next/server";
import { loadLiveSince } from "@/app/dashboard/_data/plans";

// Fast lane for the live view. The general tick (/api/os/tick, every 5s) drives
// the heavy full-page refresh (~17 loaders) for everything else; Percy's cursor
// is the one latency-critical surface, so the LiveProvider polls THIS instead.
// Call with ?after=<last seen event id>; it returns every plan/show/ui event
// newer than that (oldest first, capped) plus the new cursor (`lastId`). Tiny
// payload, service-key, server-side — no table reaches the client.

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(req: NextRequest) {
  const after = Number(req.nextUrl.searchParams.get("after") ?? 0);
  const out = await loadLiveSince(Number.isFinite(after) ? after : 0);
  return NextResponse.json(out, {
    headers: { "cache-control": "no-store" },
  });
}
