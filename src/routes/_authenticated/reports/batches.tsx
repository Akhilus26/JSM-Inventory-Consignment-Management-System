import { createFileRoute } from "@tanstack/react-router";
import { BatchesReportsPage } from "@/features/reports/batches-reports-page";

export const Route = createFileRoute("/_authenticated/reports/batches")({
  head: () => ({
    meta: [
      { title: "Batch & Expiry Reports · JSM Inventory" },
      {
        name: "description",
        content: "Batches nearing expiry, expired batches and batch movement history.",
      },
      { property: "og:title", content: "Batch & Expiry Reports · JSM Inventory" },
      {
        property: "og:description",
        content: "Batches nearing expiry, expired batches and batch movement history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BatchesReportsPage,
});
