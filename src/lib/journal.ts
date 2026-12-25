import { parseDate } from "./dates.ts";

export const ENTRY_KINDS = { daily: "Daily", free: "Free writing", gratitude: "Gratitude", reflection: "Reflection" } as const;
export const MOODS = ["Very low", "Low", "Okay", "Good", "Great"];
export const PROMPTS = [
  "What went well today?", "What is on your mind right now?", "Name three things you are grateful for.",
  "What did you learn today?", "What would make tomorrow easier?",
];
export type Entry = {
  id: string; entry_date: string; kind: keyof typeof ENTRY_KINDS; title: string; prompt: string; body: string;
  mood: number | null; hidden_at: string | null; archived_at: string | null;
};

export function parseEntry(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const entry_date = parseDate(text("entry_date")), kind = text("kind") || "daily", prompt = text("prompt"), body = text("body");
  const mood = text("mood") ? Number(text("mood")) : null;
  if (!entry_date) return { error: "Choose a date." };
  if (!Object.hasOwn(ENTRY_KINDS, kind)) return { error: "Choose a type of entry." };
  if (!body) return { error: "Write something first." };
  if (body.length > 20000 || text("title").length > 200 || prompt.length > 300) return { error: "One of the fields is too long." };
  if (mood !== null && (!Number.isInteger(mood) || mood < 1 || mood > 5)) return { error: "Choose a mood from the list." };
  return { data: { entry_date, kind, title: text("title") || `Entry, ${entry_date}`, prompt, body, mood } };
}

/** The first and last day of a YYYY-MM month, or null if it isn't one. */
export function monthRange(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${last}` };
}
