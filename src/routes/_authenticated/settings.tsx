import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  LogOut,
  Sun,
  Moon,
  Monitor,
  Type,
  TextQuote,
  KeyRound,
  PenLine,
  RotateCcw,
  Trash2,
  FileMinus,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useTheme, useFontSize, useLanguage, ThemeChoice } from "@/lib/preferences";
import { entryTitle, formatEntryDate, LANGUAGES, type Language } from "@/lib/entries";
import { Slider } from "@/components/ui/slider";
import {
  PAGE_STYLES,
  type PageStyle,
  DEFAULT_PAGE_STYLE,
  notebookPreferenceQueryOptions,
  savePageStyle,
} from "@/lib/notebook-preferences";
import { entriesQueryOptions, deletedEntriesQueryOptions, updateEntry } from "@/lib/entries";
import { t, writeUiLang, readUiLang, UiLang, useUiLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(notebookPreferenceQueryOptions),
  head: () => ({
    meta: [
      { title: "Settings — Kavitara" },
      { name: "description", content: "Settings for Kavitara" },
      { property: "og:title", content: "Settings — Kavitara" },
      { property: "og:description", content: "Settings for Kavitara" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const lang = useUiLang();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [theme, setTheme] = useTheme();
  const [fontSize, setFontSize] = useFontSize();
  const [language, setLanguage] = useLanguage();
  const [uiLang, setUiLangState] = useState<UiLang>(readUiLang());
  const [pageStyle, setPageStyleState] = useState<PageStyle>(DEFAULT_PAGE_STYLE);
  const [displayName, setDisplayName] = useState("");
  const [penName, setPenName] = useState("");
  const [saveNameStatus, setSaveNameStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [savePenNameStatus, setSavePenNameStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [exportStatus, setExportStatus] = useState<"idle" | "exporting">("idle");
  const [signOutConfirm, setSignOutConfirm] = useState(false);
  const [pendingForeverDeleteId, setPendingForeverDeleteId] = useState<string | null>(null);

  const { data: preference } = useQuery(notebookPreferenceQueryOptions);

  // Sync pageStyle from preference when preference changes
  useEffect(() => {
    if (preference?.page_style) {
      setPageStyleState(preference.page_style);
    }
  }, [preference?.page_style]);

  // Fetch display name from user metadata
  useEffect(() => {
    const metadataName =
      user.user_metadata["display_name"] ??
      user.user_metadata["full_name"] ??
      user.user_metadata["name"];
    if (typeof metadataName === "string" && metadataName.trim()) {
      setDisplayName(metadataName.trim());
    }
    const penNameValue = user.user_metadata["pen_name"];
    if (typeof penNameValue === "string") {
      setPenName(penNameValue);
    }
  }, [user]);

  const handleSavePenName = async () => {
    setSavePenNameStatus("saving");
    try {
      const { error } = await supabase.auth.updateUser({
        data: { pen_name: penName.trim() },
      });
      if (error) throw error;
      setSavePenNameStatus("saved");
      setTimeout(() => setSavePenNameStatus("idle"), 2000);
    } catch {
      setSavePenNameStatus("error");
      setTimeout(() => setSavePenNameStatus("idle"), 2000);
    }
  };

  const savePageStyleMutation = useMutation({
    mutationFn: savePageStyle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notebook-preferences"] });
    },
    onError: () => {
      setPageStyleState(DEFAULT_PAGE_STYLE);
    },
  });

  const handlePageStyleChange = (style: PageStyle) => {
    setPageStyleState(style);
    savePageStyleMutation.mutate(style);
  };

  const handleUiLangChange = (lang: UiLang) => {
    if (lang === "hi" || lang === "sa") {
      toast.info(t("Coming soon"));
      return;
    }
    writeUiLang(lang);
    setUiLangState(lang);
    // Force re-render of components using t()
    window.location.reload();
  };

  const handleSaveName = async () => {
    setSaveNameStatus("saving");
    try {
      const { error } = await supabase.auth.updateUser({
        data: { display_name: displayName.trim() },
      });
      if (error) throw error;
      setSaveNameStatus("saved");
      setTimeout(() => setSaveNameStatus("idle"), 2000);
    } catch {
      setSaveNameStatus("error");
      setTimeout(() => setSaveNameStatus("idle"), 2000);
    }
  };

  const handleExport = async () => {
    setExportStatus("exporting");
    try {
      const entries = await queryClient.fetchQuery({
        ...entriesQueryOptions,
      });
      if (entries.length === 0) return;
      const { entriesToText } = await import("@/lib/entries");
      const blob = new Blob([entriesToText(entries)], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `kavitara-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Ignore export errors
    } finally {
      setExportStatus("idle");
    }
  };

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("kavitara.draft.")) keysToRemove.push(key);
    }
    for (const key of keysToRemove) window.localStorage.removeItem(key);
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { redirect: undefined }, replace: true });
  };

  const handleResetPassword = async () => {
    if (!user.email) return;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email);
      if (error) throw error;
      toast.success("Password reset email sent.");
    } catch {
      toast.error("Could not send the password reset email.");
    }
  };

  const deleteForeverMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries", "deleted"] });
      toast.success("Entry permanently deleted");
    },
    onError: () => {
      toast.error("Could not permanently delete entry");
    },
  });

  const requestDeleteForever = (id: string) => setPendingForeverDeleteId(id);

  const confirmDeleteForever = () => {
    if (!pendingForeverDeleteId) return;
    deleteForeverMutation.mutate(pendingForeverDeleteId);
    setPendingForeverDeleteId(null);
  };

  const themeChips: {
    value: ThemeChoice;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "Match phone", icon: Monitor },
  ];

  const pageStyleChips: {
    value: PageStyle;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { value: "academic", label: "Academic", icon: TextQuote },
    { value: "vintage", label: "Vintage", icon: Type },
    { value: "old-fashioned", label: "Old fashioned", icon: PenLine },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <img src="/logo-mark.png" alt="" className="h-6 w-auto shrink-0" />
            <span className="font-serif text-2xl font-medium tracking-tight">Kavitara</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-8 pb-24 sm:py-10 sm:pb-10">
        <h1 className="text-3xl font-medium tracking-tight text-foreground mb-8">
          {t("Settings")}
        </h1>

        {/* Appearance section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Appearance")}</h2>
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("Appearance")}>
            {themeChips.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                onClick={() => setTheme(value)}
                className={
                  theme === value
                    ? "rounded-full border border-primary/40 bg-accent px-3 py-1.5 text-xs font-medium text-foreground flex items-center gap-1.5"
                    : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 flex items-center gap-1.5"
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {t(label)}
              </button>
            ))}
          </div>
        </section>

        <Separator className="my-6" />

        {/* Page style section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Page style")}</h2>
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("Page style")}>
            {pageStyleChips.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={pageStyle === value}
                onClick={() => handlePageStyleChange(value)}
                className={
                  pageStyle === value
                    ? "rounded-full border border-primary/40 bg-accent px-3 py-1.5 text-xs font-medium text-foreground flex items-center gap-1.5"
                    : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 flex items-center gap-1.5"
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {t(label)}
              </button>
            ))}
          </div>
        </section>

        <Separator className="my-6" />

        {/* Text size section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Text size")}</h2>
            <span className="text-sm font-medium text-foreground">{fontSize} px</span>
          </div>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label={t("Text size")}>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">12</span>
              <Slider
                value={[fontSize]}
                onValueChange={(value) => setFontSize(value[0] ?? 18)}
                min={12}
                max={28}
                step={1}
                className="w-full"
              />
              <span className="text-[10px] text-muted-foreground">28</span>
            </div>
            <div
              className="rounded-lg border border-border/80 bg-card p-4 font-reading transition-all duration-200"
              style={{ fontSize: `${fontSize}px` }}
              aria-live="polite"
            >
              {t("The quick brown fox")}
            </div>
          </div>
        </section>

        {/* Interface language section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Interface language")}</h2>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label={t("Interface language")}
          >
            {(["en", "ne", "hi", "sa"] as UiLang[]).map((lang) => (
              <button
                key={lang}
                type="button"
                role="radio"
                aria-checked={uiLang === lang}
                onClick={() => handleUiLangChange(lang)}
                className={
                  uiLang === lang
                    ? "rounded-full border border-primary/40 bg-accent px-3 py-1.5 text-xs font-medium text-foreground flex items-center gap-1.5"
                    : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 flex items-center gap-1.5"
                }
              >
                {t(lang === "en" ? "English" : lang === "ne" ? "Nepali" : lang === "hi" ? "Hindi" : "Sanskrit")}
              </button>
            ))}
          </div>
        </section>

        <Separator className="my-6" />

        {/* Default language section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Default language")}</h2>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label={t("Default language")}
          >
            {LANGUAGES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={language === value}
                onClick={() => setLanguage(value)}
                className={
                  language === value
                    ? "rounded-full border border-primary/40 bg-accent px-3 py-1.5 text-xs font-medium text-foreground flex items-center gap-1.5"
                    : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 flex items-center gap-1.5"
                }
              >
                {t(label)}
              </button>
            ))}
          </div>
        </section>

        <Separator className="my-6" />

        {/* Your name section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Your name")}</h2>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Label htmlFor="display-name" className="text-sm font-medium text-foreground w-20">
                {t("Your name")}
              </Label>
              <Input
                id="display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("Your name")}
                className="flex-1"
              />
            </div>
            <Button
              size="sm"
              variant={saveNameStatus === "saved" ? "secondary" : "default"}
              onClick={handleSaveName}
              disabled={saveNameStatus === "saving" || displayName.trim() === ""}
              className="w-fit"
            >
              {saveNameStatus === "saving"
                ? t("Save")
                : saveNameStatus === "saved"
                  ? t("Done")
                  : t("Save")}
            </Button>
          </div>
        </section>

        <Separator className="my-6" />

        {/* Publish as section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Publish as")}</h2>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Input
                id="pen-name"
                type="text"
                value={penName}
                onChange={(e) => setPenName(e.target.value)}
                placeholder={t("Your name")}
                className="flex-1"
              />
            </div>
            <Button
              size="sm"
              variant={savePenNameStatus === "saved" ? "secondary" : "default"}
              onClick={handleSavePenName}
              disabled={savePenNameStatus === "saving"}
              className="w-fit"
            >
              {savePenNameStatus === "saving"
                ? t("Save")
                : savePenNameStatus === "saved"
                  ? t("Done")
                  : t("Save")}
            </Button>
          </div>
        </section>

        <Separator className="my-6" />

        {/* Your writing section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Your writing")}</h2>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p className="text-sm text-muted-foreground">
              {t("Download everything as a plain-text file.")}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExport}
              disabled={exportStatus === "exporting"}
            >
              {exportStatus === "exporting" ? t("Export all") + "…" : t("Export all")}
            </Button>
          </div>
        </section>

        {/* Recently deleted section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Recently deleted")}</h2>
          </div>
          <RecentlyDeletedSection onRequestDeleteForever={requestDeleteForever} />
        </section>

        <Separator className="my-6" />

        {/* Account section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t("Account")}</h2>
          </div>

          {/* Password reset */}
          <div className="p-4 rounded-lg border border-border/50 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <KeyRound className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="font-medium text-foreground">{t("Password")}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={handleResetPassword}>
                {t("Email me a reset link")}
              </Button>
            </div>
          </div>

          <Separator className="my-6" />

          {/* Sign out */}
          <div className="p-4 rounded-lg border border-border/50 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <LogOut className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="font-medium text-foreground">{t("Sign out")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("You'll need to sign in again to access your notebook.")}
                  </p>
                </div>
              </div>
              {signOutConfirm ? (
                <div className="flex gap-2">
                  <Button variant="destructive" size="sm" onClick={handleSignOut}>
                    {t("Sign out")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSignOutConfirm(false)}>
                    {t("Cancel")}
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setSignOutConfirm(true)}>
                  {t("Sign out")}
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      {pendingForeverDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-forever-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
          >
            <div className="flex items-center gap-3 text-destructive mb-4">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h2 id="delete-forever-title" className="text-2xl font-medium">
                {t("Delete this entry forever?")}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("This permanently removes it from Recently deleted. This cannot be undone.")}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingForeverDeleteId(null)}
              >
                {t("Cancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmDeleteForever}
                disabled={deleteForeverMutation.isPending}
              >
                {deleteForeverMutation.isPending ? t("Deleting…") : t("Delete forever")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RecentlyDeletedSection({
  onRequestDeleteForever,
}: {
  onRequestDeleteForever: (id: string) => void;
}) {
  const lang = useUiLang();
  const queryClient = useQueryClient();
  const { data: deletedEntries } = useQuery(deletedEntriesQueryOptions);

  const restoreMutation = useMutation({
    mutationFn: async (id: string) => {
      await updateEntry(id, { is_deleted: false });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["entries", "deleted"] });
      toast.success("Entry restored");
    },
    onError: () => {
      toast.error("Could not restore entry");
    },
  });

  if (deletedEntries?.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <FileMinus className="h-10 w-10 mx-auto mb-2 opacity-50" />
        <p>{t("No deleted entries")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {deletedEntries?.map((entry) => {
        const deletedAt = formatEntryDate(entry.updated_at, lang);
        return (
        <div
          key={entry.id}
          className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border/50 bg-card"
        >
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground truncate">{entryTitle(entry) || t("Untitled")}</p>
            <p className="text-sm text-muted-foreground">
              {t(entry.type === "poem" ? "Poem" : entry.type === "journal" ? "Journal" : "Reading")}
              {deletedAt && ` • ${deletedAt}`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => restoreMutation.mutate(entry.id)}
              disabled={restoreMutation.isPending}
              aria-label={t("Restore")}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onRequestDeleteForever(entry.id)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              title={t("Delete forever")}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        );
      })}
    </div>
  );
}
