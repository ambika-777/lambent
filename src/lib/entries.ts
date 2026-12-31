import NepaliDate from "nepali-date-converter";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type EntryType = "poem" | "journal" | "reading";

export type Language = "en" | "ne" | "hi" | "sa";

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ne", label: "Nepali" },
  { value: "hi", label: "Hindi" },
  { value: "sa", label: "Sanskrit" },
] as const;

export interface Entry {
  id: string;
  user_id: string;
  type: EntryType;
  title: string;
  body: string;
  mood: string | null;
  tags: string[];
  is_favorite: boolean;
  is_draft: boolean;
  is_deleted: boolean;
  poet: string | null;
  source: string | null;
  language: Language;
  created_at: string;
  updated_at: string;
}

export interface EntryVersion {
  id: string;
  entry_id: string;
  user_id: string;
  title: string;
  body: string;
  created_at: string;
}

export type EntryDraft = Pick<
  Entry,
  | "type"
  | "title"
  | "body"
  | "mood"
  | "tags"
  | "is_favorite"
  | "is_draft"
  | "is_deleted"
  | "poet"
  | "source"
  | "language"
>;

export const PRIMARY_MOODS = [
  { value: "happy", label: "Happy" },
  { value: "sad", label: "Sad" },
  { value: "melancholic", label: "Melancholic" },
] as const;

export const MORE_MOODS = [
  { value: "nostalgic", label: "Nostalgic" },
  { value: "hopeful", label: "Hopeful" },
  { value: "angry", label: "Angry" },
  { value: "lonely", label: "Lonely" },
] as const;

export const MOODS = [...PRIMARY_MOODS, ...MORE_MOODS] as const;

// Display-only title: the entry's title when it has one, otherwise its first
// non-empty line trimmed to about 40 characters with an ellipsis. Never writes
// to the title column — the database keeps an empty title.
export function entryTitle(entry: Entry): string {
  if (entry.title.trim()) return entry.title;
  const firstLine = entry.body
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return "";
  return firstLine.length > 40 ? `${firstLine.slice(0, 40).trimEnd()}…` : firstLine;
}

export function entriesToText(entries: Entry[]): string {
  return entries
    .map((e) => {
      const typeLabel = e.type === "reading" ? "Reading" : e.type === "poem" ? "Poem" : "Journal";
      return [
        e.title || "Untitled",
        `${typeLabel} · ${formatEntryDate(e.created_at)}${e.mood ? ` · ${e.mood}` : ""}`,
        e.tags.length ? e.tags.map((t) => `#${t}`).join(" ") : "",
        e.poet && e.source ? `Poet: ${e.poet}\nSource: ${e.source}` : "",
        "",
        e.body,
      ]
        .filter((line, i) => i !== 2 || line)
        .join("\n");
    })
    .join("\n\n────────────\n\n");
}

export const WRITING_PROMPTS = [
  "Write about a sound you only hear late at night.",
  "Describe a book you wish you could read again for the first time.",
  "What is something small that made today feel softer?",
  "Write a short poem using the light outside your window right now.",
  "A letter to yourself five years from today.",
  "What colour does this week feel like, and why?",
  "Write about a place you've only ever visited in a story.",
  "Three things you want to remember about being eighteen.",
  "Start a poem with the line: 'I kept the quiet in my pocket…'",
  "What has been sitting unspoken at the back of your mind?",
] as const;

export const WRITING_PROMPTS_NE = [
  "राती ढिलोमा सुन्ने आवाजको बारेमा लेख्नुहोस्।",
  "पहिलो पटक जस्तै फेरि पढ्न चाहनुहुन्छ भन्ने पुस्तकको विवरण दिनुहोस्।",
  "आजलाई अलि नरम बनाउने कुनै सानो कुराको बारेमा लेख्नुहोस्।",
  "तपाईंको झ्यालबाहिरको उज्यालो प्रयोग गरी एउटा सानो कविता लेख्नुहोस्।",
  "पाँच वर्षपछिको आफैंलाई एउटा पत्र लेख्नुहोस्।",
  "यो हप्ताले कुन रङ महसुस गराउँछ, र किन?",
  "एक कथा मात्रमा भ्रमण गरौं भन्ने ठाउँको बारेमा लेख्नुहोस्।",
  "अठार वर्षको सम्झनाहरूको बारेमा तीन कुरा तपाईं सम्झिन चाहनुहुन्छ।",
  "एक कवितालाई 'I kept the quiet in my pocket…' लाइनबाट सुरु गर्नुहोस्।",
  "तपाईंको मनको पछाडि बिनाकुरा बसेको कुरा के हो?",
] as const;

export function getDailyPrompt(offset = 0, lang: string = "en"): string {
  const prompts = lang === "ne" ? WRITING_PROMPTS_NE : WRITING_PROMPTS;
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  const idx =
    (((daySeed + offset) % prompts.length) + prompts.length) % prompts.length;
  return prompts[idx] ?? prompts[0];
}

export const entriesQueryOptions = queryOptions({
  queryKey: ["entries"],
  queryFn: async (): Promise<Entry[]> => {
    const { data, error } = await supabase
      .from("entries")
      .select("*")
      .eq("is_deleted", false)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Entry[];
  },
});

export const deletedEntriesQueryOptions = queryOptions({
  queryKey: ["entries", "deleted"],
  queryFn: async (): Promise<Entry[]> => {
    const { data, error } = await supabase
      .from("entries")
      .select("*")
      .eq("is_deleted", true)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Entry[];
  },
});

export function entryQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["entries", id],
    queryFn: async (): Promise<Entry | null> => {
      const { data, error } = await supabase.from("entries").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return (data as Entry | null) ?? null;
    },
  });
}

export async function createEntry(input: Omit<EntryDraft, "is_favorite">): Promise<Entry> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Please sign in to save your writing.");

  const { data, error } = await supabase
    .from("entries")
    .insert({
      user_id: user.id,
      type: input.type,
      title: input.title,
      body: input.body,
      mood: input.mood,
      poet: input.poet,
      source: input.source,
      tags: input.tags,
      is_draft: input.is_draft,
      language: input.language ?? "en",
    } as any)
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export async function updateEntry(id: string, patch: Partial<EntryDraft>): Promise<Entry> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Please sign in to save your writing.");

  const { data, error } = await supabase
    .from("entries")
    .update(patch as any)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export async function deleteEntry(id: string): Promise<void> {
  const { error } = await supabase.from("entries").delete().eq("id", id);
  if (error) throw error;
}

export async function saveEntryVersion(
  entryId: string,
  userId: string,
  title: string,
  body: string,
): Promise<EntryVersion> {
  // Version storage is not part of the current Cloud schema.
  void entryId;
  void userId;
  void title;
  void body;
  throw new Error("Version history is not available yet.");
}

export async function getEntryVersions(entryId: string): Promise<EntryVersion[]> {
  void entryId;
  return [];
}

export async function restoreEntryVersionFromFields(
  entryId: string,
  title: string,
  body: string,
): Promise<Entry> {
  const { data, error } = await supabase
    .from("entries")
    .update({ title, body })
    .eq("id", entryId)
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export function formatEntryDate(iso: string, lang?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  const english = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
  if (lang !== "ne") return english;
  let bs = NepaliDate.fromAD(date).format("D MMMM YYYY", "np");
  bs = bs.replace("पौष", "पुस");
  return `${bs} · ${english}`;
}

export function formatMonthGroup(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export interface PublicReading {
  id: string;
  entry_id: string;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  poet: string | null;
  source: string | null;
  language: Language;
  published_at: string;
  updated_at: string;
}

// The generated Supabase types only cover `entries` and `notebook_preferences`,
// so the public_readings table is reached through a cast instead of editing the
// auto-generated client types.
const publicReadingsClient = supabase as any;

export const publicReadingsQueryOptions = queryOptions({
  queryKey: ["public_readings"],
  queryFn: async (): Promise<PublicReading[]> => {
    const { data, error } = await publicReadingsClient
      .from("public_readings")
      .select("*")
      .order("published_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as PublicReading[];
  },
});

export const publicReadingQueryOptions = (entryId: string) =>
  queryOptions({
    queryKey: ["public_readings", entryId],
    queryFn: async (): Promise<PublicReading | null> => {
      const { data, error } = await publicReadingsClient
        .from("public_readings")
        .select("*")
        .eq("entry_id", entryId)
        .maybeSingle();
      if (error) throw error;
      return data as PublicReading | null;
    },
  });

export async function publishReading(entryId: string): Promise<void> {
  const { error } = await publicReadingsClient.rpc("publish_reading", { p_entry_id: entryId });
  if (error) throw error;
}

export async function publishEntry(entryId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: entry, error: fetchError } = await publicReadingsClient
    .from("entries")
    .select("*")
    .eq("id", entryId)
    .maybeSingle();
  if (fetchError) throw fetchError;
  if (!entry) throw new Error("Entry not found.");

  const authorName =
    user?.user_metadata?.["display_name"] ??
    user?.user_metadata?.["full_name"] ??
    "Anonymous";

  const penName = user?.user_metadata?.["pen_name"];
  const poetName =
    typeof penName === "string" && penName.trim() ? penName : authorName;

  const author_name =
    typeof penName === "string" && penName.trim() ? penName : authorName;

  const { error: insertError } = await publicReadingsClient
    .from("public_readings")
    .insert({
      entry_id: entry.id,
      author_id: user.id,
      author_name,
      title: entry.title,
      body: entry.body,
      poet: poetName,
      source: entry.source,
      language: entry.language as "en" | "ne" | "hi" | "sa",
    });
  if (insertError) throw insertError;
}

export async function unpublishReading(entryId: string): Promise<void> {
  const { error } = await publicReadingsClient.rpc("unpublish_reading", { p_entry_id: entryId });
  if (error) throw error;
}

export async function isEntryPublished(entryId: string): Promise<boolean> {
  const { data, error } = await publicReadingsClient
    .from("public_readings")
    .select("id")
    .eq("entry_id", entryId)
    .maybeSingle();
  if (error) return false;
  return !!data;
}
