import { createFileRoute } from "@tanstack/react-router";
import { UsagePage } from "@/features/hospital-transactions/usage/usage-page";

export const Route = createFileRoute("/_authenticated/hospitals/usage")({
  head: () => ({
    meta: [
      { title: "Usage Confirmation · JSM Inventory" },
      {
        name: "description",
        content: "Confirm surgical implant usage and trigger billing records.",
      },
      { property: "og:title", content: "Usage Confirmation · JSM Inventory" },
      {
        property: "og:description",
        content: "Confirm surgical implant usage and trigger billing records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsagePage,
});
