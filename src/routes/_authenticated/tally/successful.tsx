import { createFileRoute } from "@tanstack/react-router";
import { TallySuccessfulPage } from "@/features/tally-integration/tally-successful-page";

export const Route = createFileRoute("/_authenticated/tally/successful")({
  head: () => ({
    meta: [
      { title: "Successful Tally Syncs · JSM Inventory" },
      { name: "description", content: "Vouchers successfully posted to TallyPrime Daybook." },
      { property: "og:title", content: "Successful Tally Syncs · JSM Inventory" },
      {
        property: "og:description",
        content: "Vouchers successfully posted to TallyPrime Daybook.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TallySuccessfulPage,
});
