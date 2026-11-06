import { createFileRoute } from "@tanstack/react-router";
import { MovementsReportsPage } from "@/features/reports/movements-reports-page";

export const Route = createFileRoute("/_authenticated/reports/movements")({
  head: () => ({
    meta: [
      { title: "Movement Reports · JSM Inventory" },
      {
        name: "description",
        content: "Complete audit trail of product movements across godowns and hospitals.",
      },
      { property: "og:title", content: "Movement Reports · JSM Inventory" },
      {
        property: "og:description",
        content: "Complete audit trail of product movements across godowns and hospitals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MovementsReportsPage,
});
