import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Globe } from "lucide-react";
import { toast } from "sonner";
import { entryTitle, formatEntryDate, updateEntry, type Entry, LANGUAGES } from "@/lib/entries";
import { t } from "@/lib/i18n";

export function EntryCard({ entry, isPublished }: { entry: Entry; isPublished?: boolean }) {
  const queryClient = useQueryClient();
  const lines = entry.body.split("\n");
  const previewLines = entry.title.trim() ? lines.slice(0, 2) : lines.slice(1, 3);
  const preview = previewLines.join("\n");

  const favoriteMutation = useMutation({
    mutationFn: () => updateEntry(entry.id, { is_favorite: !entry.is_favorite }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["entries", updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ["entries"] });
    },
    onError: () => toast.error(t("Could not update favourite.")),
  });

  return (
    <article className="group flex h-full flex-col justify-between rounded-lg border border-border/80 bg-card p-5 transition-colors hover:border-primary/40">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase text-muted-foreground">
              {entry.type === "reading" ? t("Reading") : entry.type === "poem" ? t("Poem") : t("Journal")}
            </span>
            {entry.language !== "en" && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase text-secondary-foreground">
                {t(LANGUAGES.find((l) => l.value === entry.language)?.label ?? entry.language)}
              </span>
            )}
            {isPublished && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] uppercase text-primary">
                <Globe className="h-3 w-3" />
                {t("Public")}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label={entry.is_favorite ? t("Remove from favourites") : t("Add to favourites")}
            onClick={() => favoriteMutation.mutate()}
            className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Star className={entry.is_favorite ? "h-4 w-4 fill-star text-star" : "h-4 w-4"} />
          </button>
        </div>

        <Link to="/entry/$id" params={{ id: entry.id }} className="mt-3 block">
          <h3 className="text-2xl font-medium text-foreground group-hover:text-primary">
            {entryTitle(entry)}
          </h3>
          {preview && (
            <p
              className={`mt-2.5 line-clamp-2 text-sm text-muted-foreground ${
                entry.type === "poem" ? "poem-text" : "journal-text"
              }`}
            >
              {preview}
            </p>
          )}
        </Link>
      </div>

      <div className="mt-5 border-t border-border/60 pt-3">
        {entry.mood && (
          <span className="mb-2 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-[11px] capitalize text-accent-foreground">
            {t(entry.mood)}
          </span>
        )}
        <p className="font-serif uppercase tracking-wide text-[11px] text-muted-foreground">
          {formatEntryDate(entry.created_at)}{entry.updated_at !== entry.created_at && ` · edited ${formatEntryDate(entry.updated_at)}`}
        </p>
        {entry.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <span key={tag} className="text-[11px] text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
