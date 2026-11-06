import { createFileRoute } from "@tanstack/react-router";
import { TallyPendingPage } from "@/features/tally-integration/tally-pending-page";

export const Route = createFileRoute("/_authenticated/tally/pending")({
  head: () => ({
    meta: [
      { title: "Pending Tally Sync Queue · JSM Inventory" },
      { name: "description", content: "Vouchers awaiting transmission to TallyPrime." },
      { property: "og:title", content: "Pending Tally Sync Queue · JSM Inventory" },
      { property: "og:description", content: "Vouchers awaiting transmission to TallyPrime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TallyPendingPage,
});
