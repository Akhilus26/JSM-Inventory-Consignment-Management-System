import { createFileRoute } from "@tanstack/react-router";
import { AuditLogsPage } from "@/features/system/audit-logs-page";

export const Route = createFileRoute("/_authenticated/system/audit-logs")({
  head: () => ({
    meta: [
      { title: "Audit Logs · JSM Inventory" },
      { name: "description", content: "Every create, update and delete across the system." },
      { property: "og:title", content: "Audit Logs · JSM Inventory" },
      { property: "og:description", content: "Every create, update and delete across the system." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditLogsPage,
});
