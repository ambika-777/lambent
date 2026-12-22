import { createFileRoute } from "@tanstack/react-router";
import { entriesQueryOptions } from "@/lib/entries";
import { EntryCollectionPage } from "@/components/EntryCollectionPage";

export const Route = createFileRoute("/_authenticated/poems")({
  loader: ({ context }) => context.queryClient.ensureQueryData(entriesQueryOptions),
  head: () => ({
    meta: [
      { title: "Poems — Kavitara" },
      { name: "description", content: "Your finished poems, kept together in Kavitara." },
      { property: "og:title", content: "Poems — Kavitara" },
      { property: "og:description", content: "Your finished poems, kept together in Kavitara." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <EntryCollectionPage type="poem" />,
});
