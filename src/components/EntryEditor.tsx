import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronDown, Star, Trash2, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import {
  LANGUAGES,
  MORE_MOODS,
  PRIMARY_MOODS,
  type Entry,
  type EntryDraft,
  type EntryType,
  type Language,
} from "@/lib/entries";
import { Button } from "@/components/ui/button";
import { readLanguage } from "@/lib/preferences";
import { t, useUiLang } from "@/lib/i18n";
import { RhymePanel } from "@/components/RhymePanel";
import { DevanagariKeyboard } from "@/components/DevanagariKeyboard";
import { shouldConvert, transliterateOnChange, fetchDevanagariWord, prefetchDevanagari } from "@/lib/transliterate";

interface EntryEditorProps {
  initial: EntryDraft & {
    id?: string;
    created_at?: string;
    updated_at?: string;
  };
  entryId?: string;
  prompt?: string;
  onSave: (draft: EntryDraft) => Promise<Entry | void>;
  onDone: (draft: EntryDraft) => Promise<void>;
  onStartNewPoem: (draft: EntryDraft, nextMood: string | null) => Promise<void>;
  onDelete?: () => Promise<void>;
  isPublished?: boolean;
  onPublish?: () => Promise<void>;
  onUnpublish?: () => Promise<void>;
  publishAuthorName?: string | null;
}

const LOCAL_STORAGE_KEY_PREFIX = "kavitara.draft.";

export function EntryEditor({
  initial,
  entryId,
  prompt,
  onSave,
  onDone,
  onStartNewPoem,
  onDelete,
  isPublished,
  onPublish,
  onUnpublish,
  publishAuthorName,
}: EntryEditorProps) {
  const lang = useUiLang();
  const [type, setType] = useState<EntryType>(initial.type);
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [mood, setMood] = useState<string | null>(initial.mood);
  const [language, setLanguage] = useState<Language>(initial.language ?? readLanguage());
  const [poet, setPoet] = useState<string | null>(initial.poet ?? null);
  const [source, setSource] = useState<string | null>(initial.source ?? null);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [tagInput, setTagInput] = useState("");
  const [isFavorite, setIsFavorite] = useState(initial.is_favorite);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showMoreMoods, setShowMoreMoods] = useState(false);
  const [pendingMood, setPendingMood] = useState<{ value: string | null } | null>(null);
  const [startingNew, setStartingNew] = useState(false);
  const [doneSaving, setDoneSaving] = useState(false);
  const [showRhymePanel, setShowRhymePanel] = useState(false);
  const [showDevanagariKeyboard, setShowDevanagariKeyboard] = useState(false);
  const [showRoman, setShowRoman] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [privateConfirm, setPrivateConfirm] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const keyboardPanelRef = useRef<HTMLDivElement>(null);
  const [keyboardMaxHeight, setKeyboardMaxHeight] = useState<number | undefined>(undefined);
  const wordStartRef = useRef<number | null>(null);
  const titleWordStartRef = useRef<number | null>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    if (textarea.value.length === 0) {
      textarea.setSelectionRange(0, 0);
    }
  }, []);

  function handleBodyChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = event.target.value;
    if (!promptDismissed && next !== body) {
      setPromptDismissed(true);
    }

    const prev = body;

    if (shouldConvert(language)) {
      const result = transliterateOnChange(prev, next, wordStartRef);
      if (result) {
        setBody(result.value);
        requestAnimationFrame(() => {
          textareaRef.current?.focus();
          textareaRef.current!.selectionStart = textareaRef.current!.selectionEnd = result.caret;
        });
        fetchDevanagariWord(result.word).then((fetched) => {
          setBody((current) => {
            if (!fetched || fetched === result.converted) return current;
            if (current !== result.value) return current;
            const updated =
              result.value.slice(0, result.wordStart) +
              fetched +
              result.value.slice(result.wordStart + result.converted.length);
            const delta = fetched.length - result.converted.length;
            requestAnimationFrame(() => {
              const textarea = textareaRef.current;
              if (!textarea) return;
              const start = textarea.selectionStart;
              const end = textarea.selectionEnd;
              if (start >= result.wordStart + result.converted.length) {
                textarea.selectionStart = start + delta;
                textarea.selectionEnd = end + delta;
              }
            });
            return updated;
          });
        });
      } else {
        setBody(next);
      }
      const typed = event.target.value.slice(0, event.target.selectionStart);
      const match = /([a-zA-Z]+)$/.exec(typed);
      if (match) {
        prefetchDevanagari(match[1]);
      }
      return;
    }

    setBody(next);
  }

  function handleTitleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    const prev = title;

    if (shouldConvert(language)) {
      const result = transliterateOnChange(prev, next, titleWordStartRef);
      if (result) {
        setTitle(result.value);
        requestAnimationFrame(() => {
          const input = event.target as HTMLInputElement;
          input.focus();
          input.selectionStart = input.selectionEnd = result.caret;
        });
        const typed = event.target.value.slice(0, event.target.selectionStart);
        const match = /([a-zA-Z]+)$/.exec(typed);
        if (match) prefetchDevanagari(match[1]);
        return;
      }
    }

    setTitle(next);
    const typed = event.target.value.slice(0, event.target.selectionStart);
    const match = /([a-zA-Z]+)$/.exec(typed);
    if (match) prefetchDevanagari(match[1]);
  }

  function refreshSelection() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const selected = textarea.selectionStart !== textarea.selectionEnd;
    setHasSelection((previous) => (previous === selected ? previous : selected));
  }

  const firstRender = useRef(true);
  const saveTimerRef = useRef<number | null>(null);
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const entryIdRef = useRef(entryId ?? initial.id ?? null);

  function draftStorageKey(): string {
    return `${LOCAL_STORAGE_KEY_PREFIX}${entryIdRef.current ?? "new"}`;
  }

  useEffect(() => {
    if (entryId !== undefined && entryId !== entryIdRef.current) {
      entryIdRef.current = entryId;
    }
  }, [entryId]);

  function currentDraft(): EntryDraft {
    return {
      type,
      title: title.trim(),
      body,
      mood,
      poet,
      source,
      tags,
      is_favorite: isFavorite,
      is_draft: initial.is_draft,
      language,
    };
  }

  function insertRhymedWord(word: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const pos = textarea.selectionStart;
    const textBefore = body.slice(0, pos);
    const match = textBefore.match(/([a-zA-Z']+)$/);
    const matchedWord = match?.[1];
    if (matchedWord) {
      const start = pos - matchedWord.length;
      const newBody = body.slice(0, start) + word + body.slice(pos);
      setBody(newBody);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + word.length;
        textarea.focus();
      }, 0);
    } else {
      const newBody = body.slice(0, pos) + word + body.slice(pos);
      setBody(newBody);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = pos + word.length;
        textarea.focus();
      }, 0);
    }
  }

  function insertAtCursor(text: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const pos = textarea.selectionStart;
    const newBody = body.slice(0, pos) + text + body.slice(pos);
    setBody(newBody);
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = pos + text.length;
      textarea.focus();
    }, 0);
  }

  function clearPendingTimer() {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }

  function persistDraft() {
    try {
      const key = draftStorageKey();
      const payload = JSON.stringify({
        type,
        title,
        body,
        mood,
        poet,
        source,
        tags,
        is_favorite: isFavorite,
        is_draft: initial.is_draft,
        savedAt: new Date().toISOString(),
        updated_at: initial.updated_at,
      });
      window.localStorage.setItem(key, payload);
    } catch {
      // best effort
    }
  }

  function clearPersistedDraft() {
    try {
      window.localStorage.removeItem(draftStorageKey());
    } catch {
      // best effort
    }
  }

  function restorePersistedDraft(): (EntryDraft & { savedAt?: string }) | null {
    try {
      const raw = window.localStorage.getItem(draftStorageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        type: parsed.type ?? initial.type,
        title: parsed.title ?? "",
        body: parsed.body ?? "",
        mood: parsed.mood ?? null,
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        is_favorite: !!parsed.is_favorite,
        is_draft: true,
        savedAt: parsed.savedAt,
      } as EntryDraft & { savedAt?: string };
    } catch {
      return null;
    }
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      const restored = restorePersistedDraft();
      if (restored) {
        const localNewer =
          !!restored.savedAt &&
          (!initial.updated_at || new Date(restored.savedAt) > new Date(initial.updated_at));
        if (localNewer && (restored.title.trim() || restored.body.trim())) {
          setType(restored.type);
          setTitle(restored.title);
          setBody(restored.body);
          setMood(restored.mood);
          setTags(restored.tags);
          setIsFavorite(restored.is_favorite);
          toast.info(t("Restored from this device."));
          return;
        }
      }
      if (
        restored &&
        !title.trim() &&
        !body.trim() &&
        (restored.title.trim() || restored.body.trim())
      ) {
        setType(restored.type);
        setTitle(restored.title);
        setBody(restored.body);
        setMood(restored.mood);
        setTags(restored.tags);
        setIsFavorite(restored.is_favorite);
      }
      return;
    }

    if (!title.trim() && !body.trim() && !initial.id) return;

    setSaveState("saving");
    const timer = window.setTimeout(() => {
      const request = saveQueueRef.current
        .catch(() => undefined)
        .then(() => onSaveRef.current(currentDraft()));
      saveQueueRef.current = request;

      request
        .then((saved) => {
          setSaveState("saved");
          if (saved && saved.id) entryIdRef.current = saved.id;
          persistDraft();
          // keep mirror; only remove the stale "new" key after first save
          try {
            window.localStorage.removeItem(`${LOCAL_STORAGE_KEY_PREFIX}new`);
          } catch {
            // best effort
          }
        })
        .catch((err) => {
          setSaveState("error");
          persistDraft();
          toast.error(err instanceof Error ? err.message : t("Could not save changes."));
        });
    }, 700);
    saveTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (saveTimerRef.current === timer) saveTimerRef.current = null;
    };
  }, [type, title, body, mood, tags, isFavorite, initial.id, initial.is_draft]);

  useEffect(() => {
    if (firstRender.current) return;
    if (!title.trim() && !body.trim() && !initial.id) return;
    persistDraft();
  }, [type, title, body, mood, tags, isFavorite, initial.id]);

  // Keep the line being typed visible above the keyboard panel, and cap the panel's
  // height so at least three lines of the poem stay visible while the panel is open.
  useEffect(() => {
    if (!showDevanagariKeyboard) return undefined;
    const textarea = textareaRef.current;
    const header = headerRef.current;
    const panel = keyboardPanelRef.current;
    if (!textarea || !header || !panel) return undefined;

    const root = document.documentElement;
    const lineHeightPx = parseFloat(getComputedStyle(textarea).lineHeight ?? "1.8") * parseFloat(getComputedStyle(textarea).fontSize ?? "19px") || 36;
    const threeLines = 3 * lineHeightPx;
    const maxHeight = root.clientHeight - header.offsetHeight - threeLines - 16;
    if (maxHeight > 0 && maxHeight !== keyboardMaxHeight) setKeyboardMaxHeight(maxHeight);

    function scrollLineIntoView() {
      const panelBottom = panel.getBoundingClientRect().bottom;
      const rect = textarea.getBoundingClientRect();
      const textareaBottom = rect.bottom;
      const scrollTop = textarea.scrollTop;
      if (textareaBottom > panelBottom - 8) {
        const overshoot = textareaBottom - (panelBottom - 8);
        textarea.scrollTop = Math.min(scrollTop + overshoot, textarea.scrollHeight - textarea.clientHeight);
      }
    }

    scrollLineIntoView();
    requestAnimationFrame(scrollLineIntoView);

    const onChange = () => scrollLineIntoView();
    const onSelection = () => requestAnimationFrame(scrollLineIntoView);
    textarea.addEventListener("change", onChange);
    textarea.addEventListener("input", onChange);
    textarea.addEventListener("select", onSelection);
    textarea.addEventListener("keyup", onSelection);
    textarea.addEventListener("mouseup", onSelection);
    return () => {
      textarea.removeEventListener("change", onChange);
      textarea.removeEventListener("input", onChange);
      textarea.removeEventListener("select", onSelection);
      textarea.removeEventListener("keyup", onSelection);
      textarea.removeEventListener("mouseup", onSelection);
    };
  }, [showDevanagariKeyboard, keyboardMaxHeight]);

  function addTag() {
    const cleaned = tagInput.trim().toLowerCase().replace(/^#/, "");
    if (!cleaned || tags.includes(cleaned)) {
      setTagInput("");
      return;
    }
    setTags([...tags, cleaned]);
    setTagInput("");
  }

  function requestMood(nextMood: string | null) {
    if (nextMood === mood) return;

    if (nextMood !== mood && (title.trim() || body.trim())) {
      onStartNewPoem(currentDraft(), nextMood);
    } else {
      setMood(nextMood);
    }
  }

  async function handleDone() {
    clearPendingTimer();
    setDoneSaving(true);
    setSaveState("saving");
    try {
      await saveQueueRef.current.catch(() => undefined);
      await onDone({ ...currentDraft(), is_draft: false });
      setSaveState("saved");
      clearPersistedDraft();
      try {
        window.localStorage.removeItem(`${LOCAL_STORAGE_KEY_PREFIX}new`);
      } catch {
        // best effort
      }
      toast.success(t("Saved"));
    } catch (err) {
      setSaveState("error");
      toast.error(err instanceof Error ? err.message : t("Could not finish this piece."));
    } finally {
      setDoneSaving(false);
    }
  }

  async function handleStartNew() {
    if (!pendingMood) return;
    clearPendingTimer();
    setStartingNew(true);
    try {
      await saveQueueRef.current.catch(() => undefined);
      await onStartNewPoem(currentDraft(), pendingMood.value);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Could not start a new poem."));
      setStartingNew(false);
    }
  }

  function renderMood(m: { value: string; label: string }) {
    return (
      <button
        key={m.value}
        type="button"
        onClick={() => requestMood(mood === m.value ? null : m.value)}
        className={
          mood === m.value
            ? "rounded-full bg-accent px-3 py-1 text-xs font-medium text-primary-foreground"
            : "rounded-full bg-secondary/70 px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
        }
      >
        {t(m.label)}
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background" ref={headerRef}>
        <div className="mx-auto flex flex-wrap max-w-2xl items-center justify-between gap-3 px-5 py-3">
          <Link
            to={entryId ? "/entry/$id" : "/"}
            params={entryId ? { id: entryId } : {}}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Library")}
          </Link>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              className="hidden sm:block text-xs text-muted-foreground transition-opacity duration-300"
              aria-live="polite"
            >
              {saveState === "saving" ? t("Saving") : saveState === "saved" ? t("Saved") : ""}
            </span>

            {onPublish && onUnpublish && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] px-3"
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

            <>
                <button
                  type="button"
                  onClick={() => setShowRhymePanel(true)}
                  className="min-h-[44px] px-3 text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors whitespace-nowrap"
                  aria-label={t("find a word")}
                >
                  {t("find a word")}
                </button>

                {(language === "ne" || language === "hi" || language === "sa") && (
                  <button
                    type="button"
                    onClick={() => setShowDevanagariKeyboard(true)}
                    className="min-h-[44px] px-3 text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors whitespace-nowrap"
                    aria-label={t("Devanagari keyboard")}
                  >
                    {t("keyboard")}
                  </button>
                )}

                {(language === "ne" || language === "hi" || language === "sa") && (
                  <button
                    type="button"
                    onClick={() => setShowRoman((prev) => !prev)}
                    className={
                      showRoman
                        ? "min-h-[44px] px-3 text-xs font-medium text-foreground hover:text-foreground hover:underline transition-colors whitespace-nowrap"
                        : "min-h-[44px] px-3 text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors whitespace-nowrap"
                    }
                    aria-pressed={showRoman}
                    aria-label="रोमन"
                  >
                    रोमन
                  </button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="min-h-[44px] min-w-[44px] px-3"
                  aria-label={isFavorite ? t("Remove from favourites") : t("Add to favourites")}
                  onClick={() => setIsFavorite((prev) => !prev)}
                >
                  <Star
                    className={
                      isFavorite ? "h-4 w-4 fill-star text-star" : "h-4 w-4 text-muted-foreground"
                    }
                  />
                </Button>

                {onDelete &&
                  (confirmDelete ? (
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
                        {t("Delete")}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDelete(false)}
                      >
                        {t("Cancel")}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("Delete entry")}
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  ))}
                {confirmDelete && onDelete && (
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
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setConfirmDelete(false)}
                        >
                          {t("Cancel")}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => {
                            setConfirmDelete(false);
                            onDelete();
                          }}
                        >
                          {t("Delete")}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </>

            <Button type="button" size="sm" className="min-h-[44px] px-3" onClick={handleDone} disabled={doneSaving}>
              <Check className="h-4 w-4" />
              {doneSaving ? t("Finishing…") : t("Done")}
            </Button>
          </div>
        </div>
        <span
          className="block px-5 pb-2 text-right text-[11px] text-muted-foreground sm:hidden"
          aria-live="polite"
        >
          {saveState === "saving" ? t("Saving…") : saveState === "saved" ? t("Saved") : ""}
        </span>
      </header>

      <div className="mx-auto max-w-2xl px-5">
        <RhymePanel
          isOpen={showRhymePanel}
          onClose={() => setShowRhymePanel(false)}
          onInsert={insertRhymedWord}
        />

        <DevanagariKeyboard
          ref={keyboardPanelRef}
          maxHeight={keyboardMaxHeight}
          isOpen={showDevanagariKeyboard}
          onClose={() => setShowDevanagariKeyboard(false)}
          onInsert={insertAtCursor}
          onBackspace={() => {
            const textarea = textareaRef.current;
            if (!textarea) return;
            const pos = textarea.selectionStart;
            if (pos > 0) {
              const newBody = body.slice(0, pos - 1) + body.slice(pos);
              setBody(newBody);
              setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = pos - 1;
                textarea.focus();
              }, 0);
            }
          }}
          onSpace={() => insertAtCursor(" ")}
        />
      </div>

      <main className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[60ch]">
          {(title.trim() || body.trim()) && (
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              placeholder={t("Add a title…")}
              aria-label={t("Title")}
              className="mb-1 w-full bg-transparent font-serif text-sm text-foreground/70 placeholder:font-serif placeholder:text-muted-foreground/40 focus:outline-none"
            />
          )}

          {prompt && !promptDismissed && (
            <div className="mb-1 select-none font-serif text-[19px] leading-[1.8] text-muted-foreground/70">
              {prompt}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={body}
            onChange={handleBodyChange}
            onSelect={refreshSelection}
            onKeyUp={refreshSelection}
            onMouseUp={refreshSelection}
            onClick={refreshSelection}
            placeholder={
              prompt && !promptDismissed
                ? ""
                : type === "poem"
                  ? t("Begin a line, leave room for the quiet...")
                  : t("Write whatever is on your mind today…")
            }
            rows={16}
            aria-label={type === "poem" ? t("Poem body") : t("Journal body")}
            className="block w-full resize-none bg-transparent font-reading text-[19px] leading-[1.8] text-foreground placeholder:font-reading placeholder:text-muted-foreground/50 focus:outline-none"
          />

          <details className="mt-10 border-t border-border/70 pt-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>{t("Details")}</span>
              <span className="text-xs">
                {type === "poem" ? t("Poem") : type === "journal" ? t("Journal") : t("Reading")}
                {mood ? ` · ${t(mood)}` : ""}
              </span>
            </summary>
            <div className="mt-4 space-y-5">
              <fieldset>
                <legend className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  {t("Type")}
                </legend>
                {type !== "reading" &&
                  (["poem", "journal"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setType(kind)}
                      className={
                        type === kind
                          ? "rounded-full bg-primary px-3.5 py-1 text-xs font-medium text-primary-foreground"
                          : "rounded-full bg-secondary px-3.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                      }
                    >
                      {kind === "poem" ? t("Poem") : t("Journal")}
                    </button>
                  ))}
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  {t("Mood")}
                </legend>
                <div className="flex flex-wrap items-center gap-2">
                  {PRIMARY_MOODS.map(renderMood)}
                  <button
                    type="button"
                    aria-label={showMoreMoods ? t("Fewer moods") : t("More moods")}
                    aria-expanded={showMoreMoods}
                    onClick={() => setShowMoreMoods((open) => !open)}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${showMoreMoods ? "rotate-180" : ""}`}
                    />
                  </button>
                  {showMoreMoods && MORE_MOODS.map(renderMood)}
                </div>
              </fieldset>

              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">{t("Language")}</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="rounded border-none bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {t(l.label)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                  >
                    #{tag}
                    <button
                      type="button"
                      aria-label={`${t("Remove tag")} ${tag}`}
                      onClick={() => setTags(tags.filter((item) => item !== tag))}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      addTag();
                    }
                  }}
                  onBlur={addTag}
                  placeholder={t("Add a tag…")}
                  className="w-28 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                />
              </div>
            </div>
          </details>
        </div>
      </main>

      {pendingMood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mood-choice-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
          >
            <h2 id="mood-choice-title" className="text-2xl font-medium">
              {t("A different feeling?")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("This one already has a feeling. Want to take it somewhere new, or start fresh?")}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={startingNew}
                onClick={handleStartNew}
              >
                {startingNew ? t("Saving…") : t("Write a new one")}
              </Button>
              <Button
                type="button"
                disabled={startingNew}
                onClick={() => {
                  setMood(pendingMood.value);
                  setPendingMood(null);
                }}
              >
                {t("Stick with this one")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setPendingMood(null);
                }}
              >
                {t("Don't change")}
              </Button>
            </div>
          </div>
        </div>
      )}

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
              <Button
                type="button"
                variant="outline"
                disabled={publishing}
                onClick={() => setPublishConfirm(false)}
              >
                {t("Not yet")}
              </Button>
              <Button
                type="button"
                disabled={publishing}
                onClick={async () => {
                  if (!onPublish) return;
                  setPublishing(true);
                  try {
                    await onPublish();
                    setPublishConfirm(false);
                  } finally {
                    setPublishing(false);
                  }
                }}
              >
                {publishing ? t("Saving…") : t("Yes, publish")}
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
              <Button
                type="button"
                variant="outline"
                disabled={publishing}
                onClick={() => setPrivateConfirm(false)}
              >
                {t("Keep it published")}
              </Button>
              <Button
                type="button"
                disabled={publishing}
                onClick={async () => {
                  if (!onUnpublish) return;
                  setPublishing(true);
                  try {
                    await onUnpublish();
                    setPrivateConfirm(false);
                  } finally {
                    setPublishing(false);
                  }
                }}
              >
                {publishing ? t("Saving…") : t("Make private")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
