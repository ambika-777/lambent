import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen } from "lucide-react";
import { t } from "@/lib/i18n";
import { publicReadingsQueryOptions, type PublicReading } from "@/lib/entries";
import { PublicReadingCard } from "@/components/PublicReadingCard";
import { MobileNav } from "@/components/MobileNav";

export const Route = createFileRoute("/_authenticated/read")({
  loader: async ({ context }) => context.queryClient.ensureQueryData(publicReadingsQueryOptions),
  head: () => ({
    meta: [
      { title: t("Readings — Kavitara") },
      {
        name: "description",
        content: t("Poems you've collected to read, kept separate from your own writing."),
      },
      { property: "og:title", content: t("Readings — Kavitara") },
      {
        property: "og:description",
        content: t("Poems you've collected to read, kept separate from your own writing."),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReadPage,
});

function ReadPage() {
  const { data: publicReadings, error: publicReadingsError } = useQuery(publicReadingsQueryOptions);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Library")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-20 sm:pb-0 sm:py-14">
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="mt-4 text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {t("Readings")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Everyone's readings")}
        </p>

        {publicReadingsError ? (
          <div className="mt-16 rounded-lg border border-destructive/50 bg-destructive/10 p-5 text-center">
            <p className="text-sm text-destructive">{t("Could not load public readings.")}</p>
          </div>
        ) : (
          publicReadings &&
          publicReadings.length > 0 && (
            <section className="mt-16">
              <h2 className="mt-4 mb-6 text-2xl font-medium tracking-tight text-foreground">
                {t("Everyone's")}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {publicReadings.map((reading) => (
                  <PublicReadingCard key={reading.entry_id} reading={reading} />
                ))}
              </div>
            </section>
          )
        )}
      </main>
      <MobileNav />
    </div>
  );
}
