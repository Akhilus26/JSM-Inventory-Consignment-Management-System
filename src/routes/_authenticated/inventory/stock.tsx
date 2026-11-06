import { createFileRoute } from "@tanstack/react-router";
import { StockOverviewPage } from "@/features/inventory/stock/stock-overview-page";

export const Route = createFileRoute("/_authenticated/inventory/stock")({
  head: () => ({
    meta: [
      { title: "Stock Overview · JSM Inventory" },
      {
        name: "description",
        content: "See live stock by product, batch and godown with expiry status.",
      },
      { property: "og:title", content: "Stock Overview · JSM Inventory" },
      {
        property: "og:description",
        content: "See live stock by product, batch and godown with expiry status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StockOverviewPage,
});
