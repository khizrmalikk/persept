import { NextResponse } from "next/server";
import { getRawBlob } from "@/lib/percy/github";
import { isServablePath } from "@/lib/percy/spaces";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Streams a file from Percy's repo (images, HTML design exports) for inline <img>
// and sandboxed <iframe> use on the Spaces screens. Read-only, allowlisted paths
// only, and gated to the signed-in owner. HTML is served with a tight CSP and is
// only ever embedded with sandbox="allow-scripts" (no allow-same-origin).

const HTML_CSP = [
  "default-src 'none'",
  "img-src data: blob:",
  "style-src 'unsafe-inline'",
  "font-src data:",
  "script-src 'unsafe-inline'",
  "frame-ancestors 'self'",
].join("; ");

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const devAuthBypass =
    process.env.NODE_ENV !== "production" &&
    process.env.DASHBOARD_AUTH_BYPASS === "1";
  if (!devAuthBypass) {
    const { allowed } = await currentUser();
    if (!allowed) return new NextResponse("forbidden", { status: 403 });
  }

  const { path: segments } = await ctx.params;
  const path = (segments ?? []).map(decodeURIComponent).join("/");
  if (!isServablePath(path)) {
    return new NextResponse("not allowed", { status: 403 });
  }

  const blob = await getRawBlob(path);
  if (!blob) return new NextResponse("not found", { status: 404 });

  const isHtml = blob.contentType.startsWith("text/html");
  const headers: Record<string, string> = {
    "Content-Type": blob.contentType,
    "Cache-Control": "private, max-age=60",
    "Content-Disposition": "inline",
  };
  if (isHtml) {
    headers["Content-Security-Policy"] = HTML_CSP;
    headers["X-Content-Type-Options"] = "nosniff";
  }
  return new NextResponse(blob.bytes, { status: 200, headers });
}
