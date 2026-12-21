import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, PenLine } from "lucide-react";
import { t } from "@/lib/i18n";
import { entriesQueryOptions, publicReadingsQueryOptions, type PublicReading } from "@/lib/entries";
import { EntryCard } from "@/components/EntryCard";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/MobileNav";

export const Route = createFileRoute("/_authenticated/read")({
  loader: ({ context }) => context.queryClient.ensureQueryData(entriesQueryOptions),
  head: () => ({
    meta: [
      { title: t("Read — Lambent") },
      {
        name: "description",
        content: t("Poems you've collected to read, kept separate from your own writing."),
      },
      { property: "og:title", content: t("Read — Lambent") },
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
  const { data: entries } = useSuspenseQuery(entriesQueryOptions);
  const { data: publicReadings, error: publicReadingsError } = useQuery(publicReadingsQueryOptions);
  const queryClient = useQueryClient();

  const readingEntries = entries.filter(
    (entry) => entry.type === "reading" && !entry.is_draft,
  );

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
          <Button asChild size="sm">
            <Link to="/read/new">
              <PenLine className="h-4 w-4" />
              {t("Add a reading")}
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-20 sm:pb-0 sm:py-14">
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="mt-4 text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {t("Read")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {readingEntries.length} {t(readingEntries.length === 1 ? "reading" : "readings")}
        </p>

        {readingEntries.length === 0 ? (
          <div className="mt-10 rounded-lg border border-dashed border-border py-16 text-center">
            <p className="font-serif text-2xl text-foreground">{t("A fresh page is waiting.")}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("Finished readings will live here.")}
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {readingEntries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}

        {publicReadingsError ? (
          <div className="mt-16 rounded-lg border border-destructive/50 bg-destructive/10 p-5 text-center">
            <p className="text-sm text-destructive">{t("Could not load public readings.")}</p>
          </div>
        ) : publicReadings && publicReadings.length > 0 && (
          <section className="mt-16">
            <h2 className="mt-4 mb-6 text-2xl font-medium tracking-tight text-foreground">
              {t("Everyone's")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {publicReadings.map((reading) => (
                <EntryCard
                  key={reading.entry_id}
                  entry={{
                    id: reading.entry_id,
                    user_id: reading.author_id,
                    type: "reading" as const,
                    title: reading.title,
                    body: reading.body,
                    mood: null,
                    tags: [],
                    is_favorite: false,
                    is_draft: false,
                    poet: reading.poet,
                    source: reading.source,
                    language: reading.language,
                    created_at: reading.published_at,
                    updated_at: reading.updated_at,
                  }}
                  isPublished
                />
              ))}
            </div>
          </section>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
