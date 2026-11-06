import { createFileRoute } from "@tanstack/react-router";
import { TallyDashboardPage } from "@/features/tally-integration/tally-dashboard-page";

export const Route = createFileRoute("/_authenticated/tally/")({
  head: () => ({
    meta: [
      { title: "Tally Sync Dashboard · JSM Inventory" },
      {
        name: "description",
        content: "Live overview of the TallyPrime voucher synchronisation pipeline.",
      },
      { property: "og:title", content: "Tally Sync Dashboard · JSM Inventory" },
      {
        property: "og:description",
        content: "Live overview of the TallyPrime voucher synchronisation pipeline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TallyDashboardPage,
});
