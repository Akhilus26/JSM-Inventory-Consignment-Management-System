import { createFileRoute } from "@tanstack/react-router";
import { BillingPage } from "@/features/hospital-transactions/billing/billing-page";

export const Route = createFileRoute("/_authenticated/hospitals/billing")({
  head: () => ({
    meta: [
      { title: "Billing Records · JSM Inventory" },
      {
        name: "description",
        content:
          "Billing records from confirmed surgical usage ready for Tally voucher integration.",
      },
      { property: "og:title", content: "Billing Records · JSM Inventory" },
      {
        property: "og:description",
        content:
          "Billing records from confirmed surgical usage ready for Tally voucher integration.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BillingPage,
});
