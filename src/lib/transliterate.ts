// Roman-to-Devanagari transliteration engine
// Rules: longest match first, independent vowels at start of word, consonants with halant/matra handling

const INDEPENDENT_VOWELS: [string, string][] = [
  ["aa", "आ"],
  ["ee", "ई"],
  ["oo", "ऊ"],
  ["ai", "ऐ"],
  ["au", "औ"],
  ["ri", "ऋ"],
  ["a", "अ"],
  ["i", "इ"],
  ["u", "उ"],
  ["e", "ए"],
  ["o", "ओ"],
];

const MATRAS: [string, string][] = [
  ["aa", "ा"],
  ["ee", "ी"],
  ["oo", "ू"],
  ["ai", "ै"],
  ["au", "ौ"],
  ["ri", "ृ"],
  ["i", "ि"],
  ["u", "ु"],
  ["e", "े"],
  ["o", "ो"],
];

const CONSONANTS: [string, string][] = [
  ["tth", "ठ"],
  ["ddh", "ढ"],
  ["chh", "छ"],
  ["shh", "ष"],
  ["ksh", "क्ष"],
  ["gya", "ज्ञ"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["ng", "ङ"],
  ["ch", "च"],
  ["jh", "झ"],
  ["ny", "ञ"],
  ["tt", "ट"],
  ["dd", "ड"],
  ["nn", "ण"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ"],
  ["bh", "भ"],
  ["sh", "श"],
  ["tr", "त्र"],
  ["k", "क"],
  ["g", "ग"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["w", "व"],
  ["v", "व"],
  ["s", "स"],
  ["h", "ह"],
];

function transliterateWord(word: string): string {
  const lower = word.toLowerCase();
  let result = "";
  let i = 0;
  let afterConsonant = false;

  while (i < lower.length) {
    if (afterConsonant) {
      // Check for matra or vowel after consonant
      let matchedMatra = false;

      // Check 2-char and 1-char matras
      for (const [key, val] of MATRAS) {
        if (lower.startsWith(key, i)) {
          result += val;
          i += key.length;
          afterConsonant = false;
          matchedMatra = true;
          break;
        }
      }

      if (matchedMatra) continue;

      // Check for bare 'a' (inherent vowel)
      if (lower[i] === "a") {
        i += 1;
        afterConsonant = false;
        continue;
      }

      // No vowel follows the consonant -> add halant
      result += "्";
      afterConsonant = false;
      // Do not increment i, let the next loop iteration handle lower[i] as a new consonant/char
      continue;
    }

    // Try matching consonant or independent vowel (longest match first)
    type Match = { len: number; char: string; isConsonant: boolean };
    let consonantMatch: Match | null = null;
    for (const [key, val] of CONSONANTS) {
      if (lower.startsWith(key, i)) {
        consonantMatch = { len: key.length, char: val, isConsonant: true };
        break;
      }
    }

    let vowelMatch: Match | null = null;
    for (const [key, val] of INDEPENDENT_VOWELS) {
      if (lower.startsWith(key, i)) {
        vowelMatch = { len: key.length, char: val, isConsonant: false };
        break;
      }
    }

    let bestMatch: Match | null = null;
    if (consonantMatch && vowelMatch) {
      bestMatch = consonantMatch.len >= vowelMatch.len ? consonantMatch : vowelMatch;
    } else {
      bestMatch = consonantMatch || vowelMatch;
    }

    if (bestMatch) {
      result += bestMatch.char;
      i += bestMatch.len;
      afterConsonant = bestMatch.isConsonant;
      continue;
    }

    // Unrecognized character -> pass through
    result += word[i];
    i += 1;
    afterConsonant = false;
  }

  // If word ends right after a consonant with no vowel, append halant
  if (afterConsonant) {
    result += "्";
  }

  return result;
}

export function shouldConvert(language: string): boolean {
  return language === "ne" || language === "hi" || language === "sa";
}

export function romanToDevanagari(input: string): string {
  if (!input) return input;

  // Replace Roman words with their Devanagari transliteration while preserving spaces and punctuation
  return input.replace(/[a-zA-Z]+/g, (match) => transliterateWord(match));
}

export async function fetchDevanagariWord(word: string): Promise<string | null> {
  if (!/[a-zA-Z]/.test(word)) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(
      `https://inputtools.google.com/request?text=${encodeURIComponent(word)}&itc=ne-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=test`,
      { signal: controller.signal },
    );
    if (!res.ok) return null;
    const body = await res.json();
    if (!Array.isArray(body) || body[0] !== "SUCCESS") return null;
    const candidates = body[1]?.[0]?.[1];
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    return (candidates[0] as string) ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export const WORD_CACHE: Map<string, string> = (() => {
  try {
    const raw = localStorage.getItem("kavitara-translit-cache");
    if (!raw) return new Map<string, string>();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Map<string, string>();
    return new Map<string, string>(parsed);
  } catch {
    return new Map<string, string>();
  }
})();

function cacheSet(word: string, value: string): void {
  WORD_CACHE.set(word, value);
  try {
    while (WORD_CACHE.size > 2000) {
      const firstKey = WORD_CACHE.keys().next().value;
      if (firstKey === undefined) break;
      WORD_CACHE.delete(firstKey);
    }
    localStorage.setItem("kavitara-translit-cache", JSON.stringify([...WORD_CACHE.entries()]));
  } catch {
    // ignore localStorage errors
  }
}

export function prefetchDevanagari(word: string): void {
  if (WORD_CACHE.has(word)) return;
  fetchDevanagariWord(word).then((v) => {
    if (v) cacheSet(word, v);
  });
}

// A "word" for transliteration: letters, vowel marks, digits and apostrophes.
// Anything else (spaces, newlines, punctuation) ends the word.
const WORD_CHAR_RE = /[\p{L}\p{M}\p{Nd}'’]/u;

type WordStartRef = { current: number | null };

/**
 * Compare the previous and next body text and, when the change ends a word
 * (a space or punctuation was just typed), transliterate that word in place.
 *
 * Only words that belong to the current typing run are converted, so text that
 * was already in the editor is left untouched. Returns the new value and the
 * caret position (just past the typed terminator), or null when nothing changes.
 */
export function transliterateOnChange(
  prev: string,
  next: string,
  wordStartRef: WordStartRef,
): { value: string; caret: number; word: string; wordStart: number; converted: string } | null {
  // Locate the inserted segment between prev and next.
  let prefix = 0;
  while (prefix < prev.length && prefix < next.length && prev[prefix] === next[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < prev.length - prefix &&
    suffix < next.length - prefix &&
    prev[prev.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const insStart = prefix;
  const insEnd = next.length - suffix;
  if (insEnd === insStart) return null;

  if (insEnd > 0 && WORD_CHAR_RE.test(next.charAt(insEnd - 1))) {
    // Still inside a word: remember where this word started. If it began
    // before this insertion we are extending text that already existed, so
    // mark it as such and never convert it.
    const tracked = wordStartRef.current;
    const appendingToTypedWord =
      tracked !== null && tracked >= 0 && insStart === insEnd - 1 && insStart > tracked;
    wordStartRef.current = appendingToTypedWord
      ? tracked
      : insStart > 0 && WORD_CHAR_RE.test(next.charAt(insStart - 1))
        ? -1
        : insStart;
    return null;
  }

  // The insertion ended with a terminator: find the word before it.
  let wordStart = insEnd - 1;
  while (wordStart > 0 && WORD_CHAR_RE.test(next.charAt(wordStart - 1))) {
    wordStart -= 1;
  }
  const word = next.slice(wordStart, insEnd - 1);

  const typedStart = wordStartRef.current;
  const wordIsNew = wordStart >= insStart;
  const belongsToTyping = typedStart === wordStart && typedStart >= 0;
  wordStartRef.current = null;

  if (!word || (!wordIsNew && !belongsToTyping)) return null;

  const converted = WORD_CACHE.get(word) ?? transliterateWord(word);
  if (converted === word) return null;

  const terminator = next[insEnd - 1];
  const tail = terminator === "." ? "।" + next.slice(insEnd) : next.slice(insEnd - 1);

  return {
    value: next.slice(0, wordStart) + converted + tail,
    caret: wordStart + converted.length + 1,
    word,
    wordStart,
    converted,
  };
}
