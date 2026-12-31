import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { ArrowLeft, Globe, Pencil, Star, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  entryQueryOptions,
  entryTitle,
  formatEntryDate,
  getEntryVersions,
  isEntryPublished,
  publishEntry,
  restoreEntryVersionFromFields,
  type EntryDraft,
  type EntryVersion,
  unpublishReading,
  updateEntry,
} from "@/lib/entries";
import { EntryEditor } from "@/components/EntryEditor";
import { Button } from "@/components/ui/button";
import { t, useUiLang } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/entry/$id")({
  loader: async ({ context, params }) => {
    const entry = await context.queryClient.ensureQueryData(entryQueryOptions(params.id));
    if (!entry) throw notFound();
    return entry;
  },
  head: ({ loaderData }) => {
    const title = loaderData ? entryTitle(loaderData) : "";
    return {
      meta: [
        {
          title: title ? `${title} — ${t("Kavitara")}` : `${t("Notebook page")} — ${t("Kavitara")}`,
        },
        { name: "description", content: t("A private poem or journal entry in Kavitara.") },
        { property: "og:title", content: title },
        { property: "og:description", content: t("A private poem or journal entry in Kavitara.") },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: ({ error }) => (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <div>
        <h1 className="text-2xl font-medium text-foreground">{t("Couldn't open this page")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : t("Something went wrong.")}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/">{t("Back to library")}</Link>
        </Button>
      </div>
    </div>
  ),
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <div>
        <h1 className="text-3xl font-medium text-foreground">{t("Page not found")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("This piece may have been deleted.")}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/">{t("Back to library")}</Link>
        </Button>
      </div>
    </div>
  ),
  component: EntryDetailPage,
});

function EntryDetailPage() {
  const lang = useUiLang();
  const { id } = Route.useParams();
  const { data: entry } = useSuspenseQuery(entryQueryOptions(id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<EntryVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
  const [isOwnEntry, setIsOwnEntry] = useState(true);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [privateConfirm, setPrivateConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [publishAuthorName, setPublishAuthorName] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function check() {
      const current = entry;
      if (!current) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!mounted) return;
      setIsOwnEntry(!!user && user.id === current.user_id);
      const published = await isEntryPublished(current.id);
      setIsPublished(published);
      const name = user?.user_metadata?.["full_name"] ?? null;
      setPublishAuthorName(name);
    }
    check();
    return () => {
      mounted = false;
    };
  }, [entry]);

  if (!entry) return null;

  async function handleSave(draft: Parameters<typeof updateEntry>[1]) {
    const updated = await updateEntry(id, draft);
    queryClient.setQueryData(["entries", id], updated);
    queryClient.invalidateQueries({ queryKey: ["entries"] });
    return updated;
  }

  async function handleDone(draft: EntryDraft) {
    await handleSave({ ...draft, is_draft: false });
    navigate({ to: "/", replace: true });
  }

  async function handleStartNew(draft: EntryDraft, nextMood: string | null) {
    await handleSave(draft);
    navigate({
      to: "/write/new",
      search: { type: "poem", prompt: undefined, mood: nextMood ?? undefined },
    });
  }

  async function handleDelete() {
    try {
      // If the entry is published, unpublish it first
      if (isPublished) {
        await unpublishReading(entry.id);
        queryClient.invalidateQueries({ queryKey: ["public_readings"] });
      }
      await updateEntry(id, { is_deleted: true });
      try {
        window.localStorage.removeItem(`kavitara.draft.${id}`);
      } catch {
        // best effort
      }
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      toast.success(t("Moved to Recently deleted."));
      navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not delete entry."));
    }
  }

  async function loadVersions() {
    setLoadingVersions(true);
    try {
      const list = await getEntryVersions(id);
      setVersions(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not load previous versions."));
    } finally {
      setLoadingVersions(false);
    }
  }

  async function restoreVersion(version: EntryVersion) {
    setRestoring(version.id);
    try {
      const updated = await restoreEntryVersionFromFields(
        version.entry_id,
        version.title,
        version.body,
      );
      queryClient.setQueryData(["entries", id], updated);
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      toast.success(t("Restored previous version."));
      setVersionsOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not restore that version."));
    } finally {
      setRestoring(null);
    }
  }

  async function handlePublish() {
    try {
      await publishEntry(entry.id);
      setIsPublished(true);
      toast.success(t("Published"));
      queryClient.invalidateQueries({ queryKey: ["public_readings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not publish entry."));
      throw err;
    }
  }

  async function handleUnpublish() {
    try {
      await unpublishReading(entry.id);
      setIsPublished(false);
      toast.success(t("Unpublished"));
      queryClient.invalidateQueries({ queryKey: ["public_readings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not unpublish reading."));
      throw err;
    }
  }

  if (editing) {
    return (
      <EntryEditor
        initial={{
          id: entry.id,
          type: entry.type,
          title: entry.title,
          body: entry.body,
          mood: entry.mood,
          poet: entry.poet,
          source: entry.source,
          tags: entry.tags,
          is_favorite: entry.is_favorite,
          is_draft: entry.is_draft,
          created_at: entry.created_at,
          language: entry.language,
        }}
        entryId={entry.id}
        onSave={handleSave}
        onDone={handleDone}
        onStartNewPoem={handleStartNew}
        onDelete={handleDelete}
        isPublished={isPublished}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        publishAuthorName={publishAuthorName}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-background">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link
            to="/"
            className="min-w-0 shrink-0 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Library")}
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {isOwnEntry && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                  entry.is_favorite ? t("Remove from favourites") : t("Add to favourites")
                }
                onClick={() => handleSave({ is_favorite: !entry.is_favorite })}
              >
                <Star
                  className={
                    entry.is_favorite
                      ? "h-4 w-4 fill-star text-star"
                      : "h-4 w-4 text-muted-foreground"
                  }
                />
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setVersionsOpen(true);
                loadVersions();
              }}
              disabled={loadingVersions || versionsOpen}
            >
              {t("Previous versions")}
            </Button>
            {entry.type !== "reading" && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" />
                {t("Edit")}
              </Button>
            )}
            {entry.type === "reading" && isOwnEntry && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (isPublished) {
                    setPrivateConfirm(true);
                  } else {
                    setPublishConfirm(true);
                  }
                }}
              >
                {isPublished ? t("Make private") : t("Publish")}
              </Button>
            )}
            {entry.type === "reading" && isPublished && !isOwnEntry && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] uppercase text-primary">
                <Globe className="h-3 w-3" />
                {t("Public")}
              </span>
            )}
            {isOwnEntry && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("Delete entry")}
                onClick={() => setDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="previous-versions-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg sm:p-8"
          >
            <h2 id="previous-versions-title" className="text-xl font-medium sm:text-2xl">
              {t("Previous versions")}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {versions.length === 0
                ? t("No previous versions yet.")
                : t("Restore an earlier version of this piece.")}
            </p>
            {loadingVersions ? (
              <p className="mt-4 text-sm text-muted-foreground">{t("Loading…")}</p>
            ) : versions.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">{t("No previous versions yet.")}</p>
            ) : (
              <div className="mt-4 space-y-3 max-h-[60vh] overflow-y-auto sm:max-h-[70vh]">
                {versions.map((version) => (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => restoreVersion(version)}
                    disabled={restoring === version.id}
                    className="w-full flex flex-col gap-2 rounded bg-background p-3 text-left text-sm text-foreground transition-colors hover:bg-accent disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{formatEntryDate(version.created_at, lang)}</span>
                      {restoring === version.id && (
                        <span className="text-[10px] text-muted-foreground">{t("Restoring…")}</span>
                      )}
                    </div>
                    <p className="line-clamp-2 text-muted-foreground">{version.body}</p>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setVersionsOpen(false)}>
                {t("Close")}
              </Button>
            </div>
          </div>
        </div>
      )}

      <article className="mx-auto max-w-2xl px-5 py-14 sm:py-20">
        <p className="text-xs uppercase text-muted-foreground">
          {entry.type === "reading"
            ? t("Reading")
            : entry.type === "poem"
              ? t("Poem")
              : t("Journal")}{" "}
          · {formatEntryDate(entry.created_at, lang)}
          {new Date(entry.updated_at).getTime() - new Date(entry.created_at).getTime() > 60 * 1000 &&
            ` · ${lang === "ne" ? "सम्पादित" : "edited"} ${formatEntryDate(entry.updated_at, lang)}`}
          {entry.mood ? ` · ${t(entry.mood)}` : ""}
        </p>

        <h1 className="mt-4 text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {entryTitle(entry) ||
            (entry.type === "reading"
              ? t("Untitled reading")
              : entry.type === "poem"
                ? t("Untitled poem")
                : t("Untitled entry"))}
        </h1>

        <div
          className={`mt-10 text-base text-foreground/90 sm:text-lg ${
            entry.type === "reading"
              ? "poem-text"
              : entry.type === "poem"
                ? "poem-text"
                : "journal-text"
          }`}
        >
          {entry.body || <span className="italic text-muted-foreground">{t("Empty page.")}</span>}
        </div>

        {entry.type === "reading" && entry.poet && (
          <p className="mt-12 text-base font-medium text-foreground sm:text-lg">— {entry.poet}</p>
        )}
        {entry.type === "reading" && entry.source && (
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            {t("Source")}: {entry.source}
          </p>
        )}

        {entry.tags.length > 0 && (
          <div className="mt-12 flex flex-wrap gap-2 pt-5">
            {entry.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </article>

      {publishConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-confirm-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
          >
            <h2 id="publish-confirm-title" className="text-2xl font-medium">
              {t("Make this public?")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t(
                "Anyone with the link can read this. You can take it back down any time.",
              )}
            </p>
            <p className="mt-4 text-sm text-foreground">
              {t("Published as:")} {publishAuthorName ?? t("Anonymous")}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setPublishConfirm(false)}>
                {t("Not yet")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setPublishConfirm(false);
                  publishEntry(entry.id)
                    .then(() => {
                      setIsPublished(true);
                      toast.success(t("Published"));
                      queryClient.invalidateQueries({ queryKey: ["public_readings"] });
                      navigate({ to: `/reading/${entry.id}` });
                    })
                    .catch((err) => {
                      toast.error(
                        err instanceof Error ? err.message : t("Could not publish entry."),
                      );
                    });
                }}
              >
                {t("Yes, publish")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {privateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="private-confirm-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
          >
            <h2 id="private-confirm-title" className="text-2xl font-medium">
              {t("Make your masterpiece private?")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t(
                "It leaves Readings and only you can see it again. You can publish it again any time.",
              )}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setPrivateConfirm(false)}>
                {t("Keep it published")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setPrivateConfirm(false);
                  unpublishReading(entry.id)
                    .then(() => {
                      setIsPublished(false);
                      toast.success(t("Unpublished"));
                      queryClient.invalidateQueries({ queryKey: ["public_readings"] });
                    })
                    .catch((err) => {
                      toast.error(
                        err instanceof Error ? err.message : t("Could not unpublish reading."),
                      );
                    });
                }}
              >
                {t("Make private")}
              </Button>
            </div>
          </div>
        </div>
      )}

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
                onClick={() => {
                  setDeleteConfirm(false);
                  handleDelete();
                }}
              >
                {t("Delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
