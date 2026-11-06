import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAuthUser } from "@/lib/auth-store";
import { AppLayout } from "@/components/layout/app-layout";

/**
 * Protected application shell. All staff screens live under this pathless
 * layout; unauthenticated visitors are redirected to the login page.
 */
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!getAuthUser()) throw redirect({ to: "/", replace: true });
  },
  component: AppLayout,
});
