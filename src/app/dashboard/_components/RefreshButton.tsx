"use client";

import { useFormStatus } from "react-dom";

// Sits inside the header's <form action={refreshPercy}>. useFormStatus reports that
// form's pending state so the button shows progress while the "percy" cache tag is
// revalidated; the route re-renders with fresh repo data when the action resolves.
export function RefreshButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="percy-btn percy-refresh"
      disabled={pending}
    >
      {pending ? "Refreshing…" : "Refresh"}
    </button>
  );
}
