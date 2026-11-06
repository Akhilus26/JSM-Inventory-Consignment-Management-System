import { createFileRoute } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";

/** Section layout; every page is a leaf route below it. */
export const Route = createFileRoute("/_authenticated/hospitals")({
  component: () => <Outlet />,
});
