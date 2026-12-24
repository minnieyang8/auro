import { parseDate, weekday } from "./dates.ts";
import type { Rule } from "./recurrence.ts";
import { parseTask, type Priority } from "./tasks.ts";

export type Series = Rule & {
  id: string; title: string; description: string; priority: Priority; category: string; tags: string[];
  goal_id: string | null; hidden_at: string | null; archived_at: string | null;
};

export const REPEATS = { daily: "Daily", weekly: "Weekly", days: "Selected weekdays", monthly: "Monthly", custom: "Custom interval" } as const;

/** Which choice in the form matches a stored rule. */
export function repeatOf(rule: Rule): keyof typeof REPEATS {
  if (rule.every > 1) return "custom";
  if (rule.frequency !== "weekly") return rule.frequency;
  return rule.weekdays.length === 1 && rule.weekdays[0] === weekday(rule.start_date) ? "weekly" : "days";
}

export function parseSeries(form: FormData) {
  const task = parseTask(withoutDates(form));
  if ("error" in task) return { error: task.error };
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const repeat = text("repeat");
  if (!Object.hasOwn(REPEATS, repeat)) return { error: "Choose how it repeats." };
  const start_date = parseDate(text("start_date")), end_date = parseDate(text("end_date"));
  if (!start_date) return { error: "Choose the first date." };
  if (end_date === undefined || (end_date && end_date < start_date)) return { error: "The end date must be on or after the first date." };
  let frequency: Rule["frequency"] = repeat === "daily" || repeat === "monthly" ? repeat : "weekly";
  let every = 1;
  if (repeat === "custom") {
    every = Number(text("every"));
    const unit = text("unit");
    if (!Number.isInteger(every) || every < 1 || every > 365) return { error: "Repeat every 1 to 365." };
    if (unit !== "daily" && unit !== "weekly" && unit !== "monthly") return { error: "Choose days, weeks or months." };
    frequency = unit;
  }
  let weekdays: number[] = [];
  if (frequency === "weekly") {
    weekdays = repeat === "weekly" ? [] : [...new Set(form.getAll("weekdays").map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
    if (repeat === "days" && weekdays.length === 0) return { error: "Pick at least one weekday." };
    if (weekdays.length === 0) weekdays = [weekday(start_date)];
  }
  const { title, description, priority, category, tags, goal_id } = task.data;
  return { data: { title, description, priority, category, tags, goal_id, frequency, every, weekdays, start_date, end_date } };
}

function withoutDates(form: FormData) {
  const copy = new FormData();
  for (const k of ["title", "description", "priority", "category", "tags", "goal_id"]) copy.set(k, String(form.get(k) ?? ""));
  return copy;
}
