import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatEntryDate, LANGUAGES, type Language } from "@/lib/entries";
import { publishReading } from "@/lib/entries";
import { t } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/read_/new")({
  component: ReadNewPage,
  head: () => ({
    meta: [
      { title: t("Add a reading — Kavitara") },
      { name: "description", content: t("Add a reading — Kavitara") },
      { property: "og:title", content: t("Add a reading — Kavitara") },
      { property: "og:description", content: t("Add a reading — Kavitara") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function ReadNewPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [poet, setPoet] = useState("");
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [isSaving, setIsSaving] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [entryId, setEntryId] = useState<string | null>(null);

  async function saveReading(): Promise<string | null> {
    if (!title.trim() || !body.trim() || !poet.trim() || !source.trim()) {
      toast.error(t("Title, poem, poet, and source are all required."));
      return null;
    }

    setIsSaving(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        toast.error("Please sign in to save your reading.");
        return null;
      }

      const { data, error } = await supabase
        .from("entries")
        .insert({
          user_id: user.id,
          type: "reading",
          title: title.trim(),
          body,
          poet: poet.trim(),
          source: source.trim(),
          is_draft: false,
          is_favorite: false,
          tags: [],
          mood: null,
          language,
        } as any)
        .select("*")
        .single();

      if (error) throw error;

      return data.id;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t("Could not save this reading."),
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const id = await saveReading();
    if (id) {
      toast.success(t("Reading saved."));
      navigate({ to: `/entry/${id}`, replace: true });
    }
  }

  async function handlePublish() {
    const id = await saveReading();
    if (!id) return;
    setEntryId(id);
    setPublishConfirm(true);
  }

  async function handleConfirmPublish() {
    if (!entryId) return;
    setIsSaving(true);
    try {
      await publishReading(entryId);
      toast.success(t("Published"));
      navigate({ to: `/reading/${entryId}`, replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not publish reading."));
    } finally {
      setIsSaving(false);
      setPublishConfirm(false);
      setEntryId(null);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3">
          <Link
            to="/entry/$id"
            params={{ id: entryId ?? "" }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Readings")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <div className="mb-8 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {t("Add a reading")}
          </h1>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-2">
              {t("Title")}
            </label>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("Untitled poem…")}
              className="w-full font-serif text-2xl font-medium tracking-tight text-foreground placeholder:text-muted-foreground/50 focus:outline-none sm:text-3xl"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-2">
              {t("Poem")}
            </label>
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t("Paste the poem here…")}
              rows={14}
              className="w-full resize-none bg-transparent text-base text-foreground placeholder:text-muted-foreground/50 focus:outline-none sm:text-lg poem-text"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-2">
              {t("Poet")}
            </label>
            <Input
              value={poet}
              onChange={(event) => setPoet(event.target.value)}
              placeholder={t("The poet's name…")}
              className="w-full text-base text-foreground focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-2">
              {t("Source")} <span className="text-destructive">*</span>
            </label>
            <Input
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder={t("Where the poem came from (required)…")}
              className="w-full text-base text-foreground focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              {t("Tell us where this poem came from so it stays attributed.")}
            </p>
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-2">
              {t("Language")}
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="w-full rounded border border-border bg-background px-3 py-2 text-base text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {t(l.label)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
            >
              {isSaving ? t("Saving…") : t("Save reading")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handlePublish}
              disabled={isSaving}
            >
              {isSaving ? t("Saving…") : t("Publish")}
            </Button>
          </div>
        </form>

        <p className="mt-8 text-xs text-center text-muted-foreground">
          {t("Reading saved to your private library — only you can see it.")}
        </p>

        {publishConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="publish-dialog-title"
              className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
            >
              <h2 id="publish-dialog-title" className="text-2xl font-medium">
                {t("Make this public?")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {t("Anyone with an account will be able to read this. You can take it back down any time.")}
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => setPublishConfirm(false)}
                >
                  {t("Not yet")}
                </Button>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={handleConfirmPublish}
                >
                  {isSaving ? t("Saving…") : t("Yes, publish")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
