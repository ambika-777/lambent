import { useEffect, useState } from "react";

export type UiLang = "en" | "ne" | "hi" | "sa";

const STRINGS: Record<UiLang, Record<string, string>> = {
  en: {
    "Library": "Library",
    "Write": "Write",
    "Read": "Read",
    "Settings": "Settings",
    "Home": "Home",
    "Poem": "Poem",
    "Journal": "Journal",
    "Draft": "Draft",
    "Search": "Search",
    "find a word": "find a word",
    "Done": "Done",
    "Save": "Save",
    "Cancel": "Cancel",
    "Delete": "Delete",
    "Language": "Language",
    "Interface language": "Interface language",
    "Mood": "Mood",
    "Happy": "Happy",
    "Sad": "Sad",
    "Melancholic": "Melancholic",
    "Nostalgic": "Nostalgic",
    "Hopeful": "Hopeful",
    "Angry": "Angry",
    "Lonely": "Lonely",
    "Appearance": "Appearance",
    "Light": "Light",
    "Dark": "Dark",
    "Page style": "Page style",
    "Text size": "Text size",
    "Your name": "Your name",
    "Export all": "Export all",
    "Sign out": "Sign out",
    "Add a reading": "Add a reading",
    "Title": "Title",
    "Poet": "Poet",
    "Source": "Source",
    "Reading": "Reading",
    "Save reading": "Save reading",
    "English": "English",
    "Nepali": "Nepali",
    "Coming soon": "Coming soon",
    "Your writing": "Your writing",
    "Download everything as a plain-text file.": "Download everything as a plain-text file.",
    "You'll need to sign in again to access your notebook.": "You'll need to sign in again to access your notebook.",
    "Saving…": "Saving…",
    "finished poem": "finished poem",
    "finished poems": "finished poems",
    "finished entry": "finished entry",
    "finished entries": "finished entries",
    "finished piece": "finished piece",
    "finished pieces": "finished pieces",
    "draft": "draft",
    "drafts": "drafts",
    "reading": "reading",
    "readings": "readings",
  },
  ne: {
    "Library": "पुस्तकालय",
    "Write": "लेख्नुहोस्",
    "Read": "पढ्नुहोस्",
    "Settings": "सेटिङ",
    "Home": "गृहपृष्ठ",
    "Poem": "कविता",
    "Journal": "डायरी",
    "Draft": "मस्यौदा",
    "Search": "खोज्नुहोस्",
    "find a word": "शब्द खोज्नुहोस्",
    "Done": "सकियो",
    "Save": "सुरक्षित गर्नुहोस्",
    "Cancel": "रद्द गर्नुहोस्",
    "Delete": "मेटाउनुहोस्",
    "Language": "भाषा",
    "Interface language": "एपको भाषा",
    "Mood": "मनोभाव",
    "Happy": "खुसी",
    "Sad": "दुःखी",
    "Melancholic": "विषादी",
    "Nostalgic": "सम्झनामय",
    "Hopeful": "आशावादी",
    "Angry": "रिसाएको",
    "Lonely": "एक्लो",
    "Appearance": "देखावट",
    "Light": "उज्यालो",
    "Dark": "अँध्यारो",
    "Page style": "पानाको शैली",
    "Text size": "अक्षरको आकार",
    "Your name": "तपाईंको नाम",
    "Export all": "सबै निकासा गर्नुहोस्",
    "Sign out": "साइन आउट गर्नुहोस्",
    "Add a reading": "पढाइ थप्नुहोस्",
    "Title": "शीर्षक",
    "Poet": "कवि",
    "Source": "स्रोत",
    "Reading": "पढाइ",
    "Save reading": "पढाइ सुरक्षित गर्नुहोस्",
    "English": "English",
    "Nepali": "Nepali",
    "Coming soon": "आने कुरा",
    "Your writing": "तपाईंको लेखन",
    "Download everything as a plain-text file.": "सबै कुरा साधारण-टेक्स्ट फाइलमा डाउनलोड गर्नुहोस्।",
    "You'll need to sign in again to access your notebook.": "नोटबुक पहुँच गर्न तपाईंले अर्को पटक साइन इन गर्नुपर्नेछ।",
    "Saving…": "सुरक्षित गर्दै…",
    "finished poem": "सम्पन्न कविता",
    "finished poems": "सम्पन्न कविताहरू",
    "finished entry": "सम्पन्न लेख",
    "finished entries": "सम्पन्न लेखहरू",
    "finished piece": "सम्पन्न कृति",
    "finished pieces": "सम्पन्न कृतिहरू",
    "draft": "मस्यौदा",
    "drafts": "मस्यौदाहरू",
    "reading": "पढाइ",
    "readings": "पढाइहरू",
  },
  hi: {
    "Library": "Library",
    "Write": "Write",
    "Read": "Read",
    "Settings": "Settings",
    "Home": "Home",
    "Poem": "Poem",
    "Journal": "Journal",
    "Draft": "Draft",
    "Search": "Search",
    "find a word": "find a word",
    "Done": "Done",
    "Save": "Save",
    "Cancel": "Cancel",
    "Delete": "Delete",
    "Language": "Language",
    "Interface language": "Interface language",
    "Mood": "Mood",
    "Happy": "Happy",
    "Sad": "Sad",
    "Melancholic": "Melancholic",
    "Nostalgic": "Nostalgic",
    "Hopeful": "Hopeful",
    "Angry": "Angry",
    "Lonely": "Lonely",
    "Appearance": "Appearance",
    "Light": "Light",
    "Dark": "Dark",
    "Page style": "Page style",
    "Text size": "Text size",
    "Your name": "Your name",
    "Export all": "Export all",
    "Sign out": "Sign out",
    "Add a reading": "Add a reading",
    "Title": "Title",
    "Poet": "Poet",
    "Source": "Source",
    "Reading": "Reading",
    "Save reading": "Save reading",
    "English": "English",
    "Nepali": "Nepali",
    "Coming soon": "Coming soon",
    "Your writing": "Your writing",
    "Download everything as a plain-text file.": "Download everything as a plain-text file.",
    "You'll need to sign in again to access your notebook.": "You'll need to sign in again to access your notebook.",
    "Saving…": "Saving…",
  },
  sa: {
    "Library": "Library",
    "Write": "Write",
    "Read": "Read",
    "Settings": "Settings",
    "Home": "Home",
    "Poem": "Poem",
    "Journal": "Journal",
    "Draft": "Draft",
    "Search": "Search",
    "find a word": "find a word",
    "Done": "Done",
    "Save": "Save",
    "Cancel": "Cancel",
    "Delete": "Delete",
    "Language": "Language",
    "Interface language": "Interface language",
    "Mood": "Mood",
    "Happy": "Happy",
    "Sad": "Sad",
    "Melancholic": "Melancholic",
    "Nostalgic": "Nostalgic",
    "Hopeful": "Hopeful",
    "Angry": "Angry",
    "Lonely": "Lonely",
    "Appearance": "Appearance",
    "Light": "Light",
    "Dark": "Dark",
    "Page style": "Page style",
    "Text size": "Text size",
    "Your name": "Your name",
    "Export all": "Export all",
    "Sign out": "Sign out",
    "Add a reading": "Add a reading",
    "Title": "Title",
    "Poet": "Poet",
    "Source": "Source",
    "Reading": "Reading",
    "Save reading": "Save reading",
    "English": "English",
    "Nepali": "Nepali",
    "Coming soon": "Coming soon",
    "Your writing": "Your writing",
    "Download everything as a plain-text file.": "Download everything as a plain-text file.",
    "You'll need to sign in again to access your notebook.": "You'll need to sign in again to access your notebook.",
    "Saving…": "Saving…",
  },
};

const UI_LANG_KEY = "lambent-ui-language";

export function readUiLang(): UiLang {
  if (typeof window === "undefined") return "en";
  try {
    const value = window.localStorage.getItem(UI_LANG_KEY);
    if (value === "en" || value === "ne" || value === "hi" || value === "sa") return value;
  } catch {
    // ignore
  }
  return "en";
}

export function writeUiLang(lang: UiLang): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(UI_LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function setUiLang(lang: UiLang): void {
  writeUiLang(lang);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lambent-ui-language-change", { detail: { lang } }));
  }
}

export function useUiLang(): UiLang {
  const [lang, setLang] = useState<UiLang>(readUiLang());

  useEffect(() => {
    function handleChange(e: Event) {
      const detail = (e as CustomEvent<{ lang?: UiLang }>).detail;
      if (detail?.lang !== undefined) setLang(detail.lang);
      else setLang(readUiLang());
    }
    window.addEventListener("lambent-ui-language-change", handleChange);
    return () => window.removeEventListener("lambent-ui-language-change", handleChange);
  }, []);

  return lang;
}

export function t(key: string): string {
  const lang = readUiLang();
  return STRINGS[lang][key] || STRINGS["en"][key] || key;
}
