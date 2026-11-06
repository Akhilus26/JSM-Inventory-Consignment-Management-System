import { createFileRoute } from "@tanstack/react-router";
import { TallyHistoryPage } from "@/features/tally-integration/tally-history-page";

export const Route = createFileRoute("/_authenticated/tally/history")({
  head: () => ({
    meta: [
      { title: "Tally Sync Audit History · JSM Inventory" },
      { name: "description", content: "Audit trace of all transactions dispatched to TallyPrime." },
      { property: "og:title", content: "Tally Sync Audit History · JSM Inventory" },
      {
        property: "og:description",
        content: "Audit trace of all transactions dispatched to TallyPrime.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TallyHistoryPage,
});
