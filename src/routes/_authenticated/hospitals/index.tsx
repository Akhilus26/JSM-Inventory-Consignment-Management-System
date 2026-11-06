import { createFileRoute } from "@tanstack/react-router";
import { HospitalsPage } from "@/features/masters/hospitals/hospitals-page";

export const Route = createFileRoute("/_authenticated/hospitals/")({
  head: () => ({
    meta: [
      { title: "Hospitals · JSM Inventory" },
      {
        name: "description",
        content: "Manage hospital clients, OT contacts and billing ledgers.",
      },
      { property: "og:title", content: "Hospitals · JSM Inventory" },
      {
        property: "og:description",
        content: "Manage hospital clients, OT contacts and billing ledgers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HospitalsPage,
});
