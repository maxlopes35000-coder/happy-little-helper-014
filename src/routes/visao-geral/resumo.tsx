import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Backward-compatible route for older dashboard links.
 * The canonical authenticated command center lives at /dashboard.
 */
export const Route = createFileRoute("/visao-geral/resumo")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
