import { createFileRoute } from "@tanstack/react-router";
import { DoctorsPage } from "@/features/masters/doctors/doctors-page";

export const Route = createFileRoute("/_authenticated/doctors")({
  head: () => ({
    meta: [
      { title: "Doctors · JSM Inventory" },
      {
        name: "description",
        content: "Surgeon directory and hospital associations for surgical consignments.",
      },
      { property: "og:title", content: "Doctors · JSM Inventory" },
      {
        property: "og:description",
        content: "Surgeon directory and hospital associations for surgical consignments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DoctorsPage,
});
