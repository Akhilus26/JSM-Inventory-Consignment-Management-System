import { createFileRoute } from "@tanstack/react-router";
import { ReturnsReportsPage } from "@/features/reports/returns-reports-page";

export const Route = createFileRoute("/_authenticated/reports/returns")({
  head: () => ({
    meta: [
      { title: "Returns Reports · JSM Inventory" },
      { name: "description", content: "Return rates by hospital and root-cause analysis." },
      { property: "og:title", content: "Returns Reports · JSM Inventory" },
      { property: "og:description", content: "Return rates by hospital and root-cause analysis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReturnsReportsPage,
});
