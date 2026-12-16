"use server";

import { updateTag } from "next/cache";
import { currentUser } from "@/lib/supabase/server";

// The Refresh button's action. Re-checks the signed-in user against the allowlist
// (the same gate as the dashboard layout) before busting the "percy" cache tag, so
// only an allowed owner can force a re-read of the repo. No-op for anyone else.
//
// Next 16 split the old single-arg revalidateTag("percy"): updateTag is its
// in-server-action form (immediate expiry + read-your-own-writes), so the re-render
// after this action shows fresh repo data straight away.
export async function refreshPercy() {
  const { allowed } = await currentUser();
  if (!allowed) return;
  updateTag("percy");
}
