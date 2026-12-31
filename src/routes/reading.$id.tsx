import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { publicReadingQueryOptions, formatEntryDate } from "@/lib/entries";
import { t, useUiLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reading/$id")({
  loader: async ({ context, params }) => {
    let reading;
    try {
      reading = await context.queryClient.ensureQueryData(publicReadingQueryOptions(params.id));
    } catch {
      throw notFound();
    }
    if (!reading) throw notFound();
    return reading;
  },
  head: ({ loaderData }) => {
    const reading = loaderData;
    return {
      meta: [
        { title: reading ? `${reading.title} — ${t("Kavitara")}` : t("Readings — Kavitara") },
        { name: "description", content: t("A poem from the Kavitara public library.") },
        { property: "og:title", content: reading?.title },
        { property: "og:description", content: t("A poem from the Kavitara public library.") },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <div>
        <h1 className="text-3xl font-medium text-foreground">{t("Piece not found")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("This piece may have been private or deleted.")}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/auth" search={{ redirect: undefined }}>
            {t("Back to Kavitara")}
          </Link>
        </Button>
      </div>
    </div>
  ),
  component: ReadingPage,
});

function ReadingPage() {
  const lang = useUiLang();
  const { id } = Route.useParams();
  const { data: reading } = useSuspenseQuery(publicReadingQueryOptions(id));

  if (!reading) return null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-3xl items-center px-5 py-4">
          <Link
            to="/auth"
            search={{ redirect: undefined }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Kavitara")}
          </Link>
        </div>
      </header>

      <article className="mx-auto mt-16 max-w-[60ch] px-5 sm:mt-24">
        <header className="mb-10">
          <h1 className="text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
            {reading.title}
          </h1>
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <span>{reading.author_name}</span>
            <span>•</span>
            <time dateTime={reading.published_at}>{formatEntryDate(reading.published_at, lang)}</time>
          </div>
        </header>

        <div
          className={`text-base text-foreground/90 sm:text-lg poem-text`}
          style={{ lineHeight: 1.8 }}
        >
          {reading.body}
        </div>

        {(reading.poet || reading.source) && (
          <footer className="mt-16 border-t border-border/50 pt-8 text-sm text-muted-foreground">
            {reading.poet && reading.poet !== reading.author_name && (
              <p>
                {t("Original poet")}: {reading.poet}
              </p>
            )}
            {reading.source && (
              <p className="mt-1">
                {t("Source")}: {reading.source}
              </p>
            )}
          </footer>
        )}
      </article>
    </div>
  );
}
