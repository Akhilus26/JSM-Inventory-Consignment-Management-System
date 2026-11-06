import { createFileRoute } from "@tanstack/react-router";
import { BatchesPage } from "@/features/masters/batches/batches-page";

export const Route = createFileRoute("/_authenticated/batches")({
  head: () => ({
    meta: [
      { title: "Batches · JSM Inventory" },
      {
        name: "description",
        content: "Track batch numbers, expiry dates, locations and allocation statuses.",
      },
      { property: "og:title", content: "Batches · JSM Inventory" },
      {
        property: "og:description",
        content: "Track batch numbers, expiry dates, locations and allocation statuses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BatchesPage,
});
