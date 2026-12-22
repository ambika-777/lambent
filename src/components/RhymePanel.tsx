import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { t } from "@/lib/i18n";

const STOP_WORDS = new Set([
  "the",
  "a",
  "be",
  "it",
  "by",
  "my",
  "so",
  "go",
  "do",
  "to",
  "of",
  "in",
  "on",
  "is",
  "at",
  "or",
  "an",
  "and",
  "but",
  "for",
  "if",
  "we",
  "he",
  "she",
  "me",
  "us",
  "you",
  "i",
]);

const CACHE: Record<string, RhymeData> = {};

interface RhymeData {
  rhymes: string[];
  nearRhymes: string[];
  synonyms: string[];
  antonyms: string[];
  related: string[];
  rawRelated: WordResult[];
}

interface WordResult {
  word: string;
  score: number;
  numSyllables?: number;
  tags?: string[];
}

function extractFreq(tags?: string[]): number | undefined {
  if (!tags) return undefined;
  const freqTag = tags.find((t) => t.startsWith("f:"));
  if (!freqTag) return undefined;
  const freq = parseFloat(freqTag.slice(2));
  return isNaN(freq) ? undefined : freq;
}

async function fetchWords(
  word: string,
  rel: "rel_rhy" | "rel_nry" | "rel_syn" | "rel_ant" | "ml",
): Promise<WordResult[]> {
  const res = await fetch(
    `https://api.datamuse.com/words?${rel}=${encodeURIComponent(word)}&max=200&md=f`,
  );
  if (!res.ok) throw new Error("no connection");
  return res.json();
}

function countSyllables(word: string): number {
  const vowels = word.toLowerCase().match(/[aeiouy]+/g);
  return vowels ? vowels.length : 1;
}

async function fetchTargetSyllables(word: string): Promise<number | undefined> {
  try {
    const res = await fetch(
      `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&md=s&max=1`,
    );
    if (!res.ok) return undefined;
    const results = await res.json();
    const first = Array.isArray(results) ? results[0] : undefined;
    return typeof first?.numSyllables === "number" ? first.numSyllables : undefined;
  } catch {
    return undefined;
  }
}

function filterAndRank(word: string, results: WordResult[], targetSyllables: number): string[] {
  const seen = new Set<string>();
  return results
    .filter((r) => {
      const w = r.word.toLowerCase();
      if (w.includes(" ")) return false;
      if (STOP_WORDS.has(w)) return false;
      if (seen.has(w)) return false;
      seen.add(w);
      return true;
    })
    .sort((a, b) => {
      const aSyllables = a.numSyllables ?? countSyllables(a.word);
      const bSyllables = b.numSyllables ?? countSyllables(b.word);
      const aDiff = Math.abs(aSyllables - targetSyllables);
      const bDiff = Math.abs(bSyllables - targetSyllables);
      if (aDiff !== bDiff) return aDiff - bDiff;
      const freqA = extractFreq(a.tags);
      const freqB = extractFreq(b.tags);
      if (freqA !== undefined && freqB !== undefined && freqA !== freqB) {
        return freqB - freqA;
      }
      return (b.score ?? 0) - (a.score ?? 0);
    })
    .map((r) => r.word);
}

function filterByFreqAndSyllables(
  results: WordResult[],
  minSyllables: number,
  maxFreq: number,
  minFreq: number,
): string[] {
  const seen = new Set<string>();
  return results
    .filter((r) => {
      const w = r.word.toLowerCase();
      if (w.includes(" ")) return false;
      if (STOP_WORDS.has(w)) return false;
      if (seen.has(w)) return false;
      seen.add(w);

      const syllables = r.numSyllables ?? countSyllables(r.word);
      if (syllables < minSyllables) return false;

      const freq = extractFreq(r.tags);
      if (freq === undefined) return false;
      if (freq > maxFreq || freq < minFreq) return false;

      return true;
    })
    .sort((a, b) => {
      const freqA = extractFreq(a.tags)!;
      const freqB = extractFreq(b.tags)!;
      return freqA - freqB; // rarest first (lowest frequency first)
    })
    .map((r) => r.word);
}

async function fetchAll(word: string): Promise<RhymeData> {
  const apiSyllables = await fetchTargetSyllables(word);
  const targetSyllables = apiSyllables ?? countSyllables(word);
  const [rhymes, nearRhymes, synonyms, antonyms, related] = await Promise.all([
    fetchWords(word, "rel_rhy"),
    fetchWords(word, "rel_nry"),
    fetchWords(word, "rel_syn"),
    fetchWords(word, "rel_ant"),
    fetchWords(word, "ml"),
  ]);
  return {
    rhymes: filterAndRank(word, rhymes, targetSyllables),
    nearRhymes: filterAndRank(word, nearRhymes, targetSyllables),
    synonyms: filterAndRank(word, synonyms, targetSyllables),
    antonyms: filterAndRank(word, antonyms, targetSyllables),
    related: filterAndRank(word, related, targetSyllables),
    rawRelated: related,
  };
}

interface RhymePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (word: string) => void;
}

export function RhymePanel({ isOpen, onClose, onInsert }: RhymePanelProps) {
  const [word, setWord] = useState("");
  const [data, setData] = useState<RhymeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [mode, setMode] = useState("rhymes");
  const debounceRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wordInputRef = useRef<HTMLInputElement>(null);

  function fetchWithDebounce(word: string) {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      if (CACHE[word]) {
        setData(CACHE[word]);
        setError(false);
        return;
      }
      setLoading(true);
      setError(false);
      try {
        const result = await fetchAll(word);
        CACHE[word] = result;
        setData(result);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }, 250);
  }

  useEffect(() => {
    if (!isOpen) return;
    setWord("");
    setData(null);
    setLoading(false);
    setError(false);
    window.setTimeout(() => wordInputRef.current?.focus(), 0);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function onClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", onKeyDown);
      document.addEventListener("mousedown", onClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  let currentList: string[] = [];
  if (data) {
    if (mode === "rhymes") currentList = data.rhymes;
    else if (mode === "near") currentList = data.nearRhymes;
    else if (mode === "synonyms") currentList = data.synonyms;
    else if (mode === "antonyms") currentList = data.antonyms;
    else if (mode === "deeper") currentList = filterByFreqAndSyllables(data.rawRelated, 2, 8, 0.05);
  }

  const modeButtons = [
    { label: "rhymes", key: "rhymes" },
    { label: "near", key: "near" },
    { label: "synonyms", key: "synonyms" },
    { label: "antonyms", key: "antonyms" },
    { label: "deeper", key: "deeper" },
  ];

  return (
    <div
      ref={panelRef}
      className="border-t border-border/70 bg-background"
      style={{ animation: "slideDown 150ms ease-out" }}
    >
      <div className="mx-auto max-w-3xl px-5 py-3">
        <div className="flex items-center gap-2">
          <input
            ref={wordInputRef}
            type="text"
            value={word}
            onChange={(event) => {
              const next = event.target.value;
              setWord(next);
              if (next.trim()) fetchWithDebounce(next.trim());
              else {
                setData(null);
                setLoading(false);
                setError(false);
              }
            }}
            placeholder={t("type a word to find rhymes…")}
            className="min-w-0 flex-1 border-b border-border/60 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/60 focus:outline-none"
            aria-label={t("Type a word to find rhymes")}
            autoFocus
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground hover:bg-accent rounded"
            aria-label={t("Close rhyme panel")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading && <div className="mt-3 text-sm text-muted-foreground">{t("loading…")}</div>}

        {error && <div className="mt-3 text-sm text-muted-foreground">{t("no connection")}</div>}

        {!loading && !error && data && (
          <>
            <div className="mt-3 flex gap-4 border-b border-border/40 pb-2">
              {modeButtons.map(({ label, key }) => {
                const isSelected = mode === label;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMode(label)}
                    className={
                      label === mode
                        ? "text-xs text-foreground border-b border-foreground/60 pb-0.5"
                        : "text-xs text-muted-foreground"
                    }
                  >
                    {t(label)}
                  </button>
                );
              })}
            </div>

            {currentList.length > 0 ? (
              <div className="mt-2 grid max-h-44 grid-cols-2 gap-x-4 gap-y-1 overflow-y-auto sm:grid-cols-3">
                {currentList.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      onInsert(w);
                      onClose();
                    }}
                    className="text-left text-sm text-foreground hover:text-primary"
                  >
                    {w}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3 text-sm text-muted-foreground">
                {t("nothing for this word.")}
                {mode === "antonyms" && data.synonyms.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMode("synonyms")}
                    className="ml-2 underline hover:text-foreground"
                  >
                    {t("synonyms?")}
                  </button>
                )}
                {mode === "synonyms" && data.related.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMode("deeper")}
                    className="ml-2 underline hover:text-foreground"
                  >
                    {t("related?")}
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {!loading &&
          !error &&
          data &&
          !data.rhymes.length &&
          !data.nearRhymes.length &&
          !data.synonyms.length &&
          !data.antonyms.length &&
          !data.related.length && (
            <div className="mt-3 text-sm text-muted-foreground">{t("nothing for this word.")}</div>
          )}
      </div>
    </div>
  );
}
