import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/system/settings-page";

export const Route = createFileRoute("/_authenticated/system/settings")({
  head: () => ({
    meta: [
      { title: "Settings · JSM Inventory" },
      { name: "description", content: "System, company, Tally and approval threshold settings." },
      { property: "og:title", content: "Settings · JSM Inventory" },
      {
        property: "og:description",
        content: "System, company, Tally and approval threshold settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});
