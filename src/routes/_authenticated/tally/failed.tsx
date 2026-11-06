import { createFileRoute } from "@tanstack/react-router";
import { TallyFailedPage } from "@/features/tally-integration/tally-failed-page";

export const Route = createFileRoute("/_authenticated/tally/failed")({
  head: () => ({
    meta: [
      { title: "Failed Tally Syncs · JSM Inventory" },
      {
        name: "description",
        content: "Inspect rejected vouchers, modify payloads and retry sync.",
      },
      { property: "og:title", content: "Failed Tally Syncs · JSM Inventory" },
      {
        property: "og:description",
        content: "Inspect rejected vouchers, modify payloads and retry sync.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TallyFailedPage,
});
