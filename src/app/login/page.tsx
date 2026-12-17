import type { Viewport } from "next";
import { LoginView } from "./LoginView";
import "./login.css";

// Dark sign-in surface — override the light root default for mobile chrome.
export const viewport: Viewport = {
  themeColor: "#0c0c0c",
  colorScheme: "dark",
};

// Public sign-in — OUTSIDE /dashboard. Dark v12 look (see LOGIN.md): a live clock,
// the Persept mark, and email + password via the signInWithPassword action. This
// server shell reads the ?error / ?next / ?sent flags, then hands off to the
// interactive client view.
export const dynamic = "force-dynamic";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; sent?: string }>;
}) {
  const { error, next, sent } = await searchParams;
  return (
    <LoginView
      error={error ?? null}
      next={next ?? "/dashboard"}
      sentTo={sent ?? null}
    />
  );
}
