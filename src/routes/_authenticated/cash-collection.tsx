import { createFileRoute } from "@tanstack/react-router";
import { CashCollectionPage } from "@/features/cash-collection/cash-collection-page";

export const Route = createFileRoute("/_authenticated/cash-collection")({
  head: () => ({
    meta: [
      { title: "Cash & Cheque Collection · JSM Inventory" },
      {
        name: "description",
        content: "Hospital payment collections, receipt logs and Tally reconciliation.",
      },
      { property: "og:title", content: "Cash & Cheque Collection · JSM Inventory" },
      {
        property: "og:description",
        content: "Hospital payment collections, receipt logs and Tally reconciliation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CashCollectionPage,
});

