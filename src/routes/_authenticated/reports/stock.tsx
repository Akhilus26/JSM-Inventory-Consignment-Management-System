import { createFileRoute } from "@tanstack/react-router";
import { StockReportsPage } from "@/features/reports/stock-reports-page";

export const Route = createFileRoute("/_authenticated/reports/stock")({
  head: () => ({
    meta: [
      { title: "Stock Reports · JSM Inventory" },
      { name: "description", content: "Stock position, valuation and ageing reports." },
      { property: "og:title", content: "Stock Reports · JSM Inventory" },
      { property: "og:description", content: "Stock position, valuation and ageing reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StockReportsPage,
});
