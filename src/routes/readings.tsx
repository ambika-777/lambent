import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen } from "lucide-react";
import { publicReadingsQueryOptions } from "@/lib/entries";
import { t } from "@/lib/i18n";
import { PublicReadingCard } from "@/components/PublicReadingCard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/readings")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(publicReadingsQueryOptions),
  head: () => ({
    meta: [
      { title: t("Public readings") },
      { name: "description", content: t("A poem from the Kavitara public library.") },
      { property: "og:title", content: t("Public readings") },
      { property: "og:description", content: t("A poem from the Kavitara public library.") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReadingsPage,
});

function ReadingsPage() {
  const { data: publicReadings } = useSuspenseQuery(publicReadingsQueryOptions);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <Link
            to="/auth"
            search={{ redirect: undefined }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Back to Kavitara")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-20 sm:pb-0 sm:py-14">
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="mt-4 text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {t("Public readings")}
        </h1>

        {!publicReadings || publicReadings.length === 0 ? (
          <div className="mt-10 rounded-lg border border-dashed border-border py-16 text-center">
            <p className="font-serif text-2xl text-foreground">
              {t("A fresh page is waiting.")}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("No public readings yet.")}
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {publicReadings.map((reading) => (
              <PublicReadingCard key={reading.entry_id} reading={reading} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
