import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Globe, Trash2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  entryTitle,
  formatEntryDate,
  updateEntry,
  unpublishReading,
  type Entry,
  LANGUAGES,
} from "@/lib/entries";
import { t, useUiLang } from "@/lib/i18n";

export function EntryCard({ entry, isPublished }: { entry: Entry; isPublished?: boolean }) {
  const lang = useUiLang();
  const queryClient = useQueryClient();
  const [deleteConfirm, setDeleteConfirm] = useState(false);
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

  const deleteMutation = useMutation({
    mutationFn: async () => {
      // If the entry is published, unpublish it first
      if (isPublished) {
        await unpublishReading(entry.id);
      }
      await updateEntry(entry.id, { is_deleted: true });
    },
    onSuccess: () => {
      // Clear local draft mirror
      try {
        window.localStorage.removeItem(`kavitara.draft.${entry.id}`);
      } catch {
        // best effort
      }
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["public_readings"] });
      toast.success(t("Moved to Recently deleted."));
    },
    onError: () => {
      toast.error(t("Could not delete entry."));
    },
  });

  function handleDelete() {
    deleteMutation.mutate();
    setDeleteConfirm(false);
  }

  return (
    <>
      <article className="group flex h-full flex-col justify-between rounded-lg bg-card p-5 transition-colors">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase text-muted-foreground">
                {entry.type === "reading"
                  ? t("Reading")
                  : entry.type === "poem"
                    ? t("Poem")
                    : t("Journal")}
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
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={
                  entry.is_favorite ? t("Remove from favourites") : t("Add to favourites")
                }
                onClick={() => favoriteMutation.mutate()}
                className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                <Star className={entry.is_favorite ? "h-4 w-4 fill-star text-star" : "h-4 w-4"} />
              </button>
              <button
                type="button"
                aria-label={t("Delete entry")}
                onClick={() => setDeleteConfirm(true)}
                className="rounded p-1 text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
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

        <div className="mt-5 pt-3">
          {entry.mood && (
            <span className="mb-2 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-[11px] capitalize text-accent-foreground">
              {t(entry.mood)}
            </span>
          )}
          <p className="font-serif uppercase tracking-wide text-[11px] text-muted-foreground">
            {formatEntryDate(entry.created_at, lang)}
            {new Date(entry.updated_at).getTime() - new Date(entry.created_at).getTime() > 60 * 1000 &&
              ` · ${lang === "ne" ? "सम्पादित" : "edited"} ${formatEntryDate(entry.updated_at, lang)}`}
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

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
          >
            <div className="flex items-center gap-3 text-destructive mb-4">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h2 id="delete-confirm-title" className="text-2xl font-medium">
                {t("Delete this piece?")}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t(
                "It will move to Recently deleted in Settings. You can restore it from there, or delete it forever.",
              )}
            </p>
            {isPublished && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("If published, it will also be removed from public readings.")}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setDeleteConfirm(false)}>
                {t("Cancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? t("Deleting…") : t("Delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
