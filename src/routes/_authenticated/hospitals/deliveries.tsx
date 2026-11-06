import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage } from "@/features/hospital-transactions/deliveries/deliveries-page";

export const Route = createFileRoute("/_authenticated/hospitals/deliveries")({
  head: () => ({
    meta: [
      { title: "Hospital Deliveries & Challans · JSM Inventory" },
      {
        name: "description",
        content:
          "Track hospital delivery challans, allocated batches and receiver acknowledgement.",
      },
      { property: "og:title", content: "Hospital Deliveries & Challans · JSM Inventory" },
      {
        property: "og:description",
        content:
          "Track hospital delivery challans, allocated batches and receiver acknowledgement.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeliveriesPage,
});
