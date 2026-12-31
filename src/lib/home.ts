import type { Entry } from "@/lib/entries";

export const DAILY_QUIET_LINES = [
  "There is no hurry here; the page can wait for you.",
  "A small honest line is enough for today.",
  "Let whatever you are feeling take its own shape.",
  "Some thoughts become gentler once they are written down.",
  "Keep a little room for the words you did not expect.",
  "Today only asks for one true sentence.",
  "The quiet has a way of telling you what matters.",
] as const;

export const DAILY_QUIET_LINES_NE = [
  "यहाँ कुनै जल्दी हुँदैन; पाना तपाईंको लागि पर्खिरहेको छ।",
  "आजका लागि एउटा सानो ईमानदार लेखले पर्याप्त हुन्छ।",
  "आपको भनाइ कसैले लिने भए पनि त्यसैले नै आफ्नै आकार लिने चल्छ।",
  "कतिपय विचार लेखेपछि नै हल्का हुन्छन्।",
  "अपेक्षित नभएका शब्दका लागि थोरै ठाउँ राख्नुहोस्।",
  "आजले एउटा सच्चा वाक्य मात्र सोध्छ।",
  "नीरवताले आफैंले के महत्त्वपूर्ण छ भन्न सक्छ।",
] as const;

export function getDailyQuietLine(now = new Date(), lang: string = "en"): string {
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  const lines = lang === "ne" ? DAILY_QUIET_LINES_NE : DAILY_QUIET_LINES;
  return lines[daySeed % lines.length] ?? lines[0];
}

export function getWeeklyRememberedPoem(entries: Entry[], now = new Date()): Entry | null {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const oldPoems = entries
    .filter(
      (entry) =>
        entry.type === "poem" &&
        !entry.is_draft &&
        new Date(entry.created_at).getTime() <= sevenDaysAgo,
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  if (oldPoems.length === 0) return null;
  const week = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
  return oldPoems[week % oldPoems.length] ?? oldPoems[0] ?? null;
}
