import { addDays, weekday, weekStart } from "./dates.ts";

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const HISTORY_DAYS = 400;

export type Schedule = { frequency: "days" | "weekly"; days: number[]; weekly_target: number };
export type Habit = Schedule & {
  id: string; title: string; description: string; time_of_day: "anytime" | "morning" | "evening";
  hidden_at: string | null; archived_at: string | null; habit_checkins: { day: string }[];
};

/** Streaks count scheduled days, or whole weeks for weekly habits. An unfinished today or this week does not break one. */
export function streaks(s: Schedule, checkins: string[], today: string): { current: number; best: number; unit: "day" | "week" } {
  const unit = s.frequency === "weekly" ? "week" : "day";
  const done = new Set(checkins.filter((d) => d <= today));
  if (done.size === 0) return { current: 0, best: 0, unit };
  const first = [...done].sort()[0];
  const periods: boolean[] = [];
  if (s.frequency === "weekly") {
    for (let week = weekStart(first); week <= today; week = addDays(week, 7)) {
      const count = Array.from({ length: 7 }, (_, i) => addDays(week, i)).filter((d) => done.has(d)).length;
      const met = count >= s.weekly_target;
      if (met || addDays(week, 6) < today) periods.push(met);
    }
  } else {
    for (let day = first; day <= today; day = addDays(day, 1)) {
      // A check-in on an unscheduled day neither extends nor breaks a streak.
      if (s.days.includes(weekday(day)) && (done.has(day) || day < today)) periods.push(done.has(day));
    }
  }
  let run = 0, best = 0;
  for (const met of periods) { run = met ? run + 1 : 0; best = Math.max(best, run); }
  return { current: run, best, unit };
}

export function dueToday(s: Schedule, checkins: string[], today: string): boolean {
  if (checkins.includes(today)) return true;
  if (s.frequency === "days") return s.days.includes(weekday(today));
  return checkins.filter((d) => d >= weekStart(today) && d <= today).length < s.weekly_target;
}

export function parseHabit(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title"), description = text("description");
  const time_of_day = text("time_of_day") || "anytime", frequency = text("frequency") || "days";
  const days = [...new Set(form.getAll("days").map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  const weekly_target = Number(text("weekly_target") || 3);
  if (!title || title.length > 200) return { error: "Give the habit a name of up to 200 characters." };
  if (description.length > 2000) return { error: "Description is limited to 2000 characters." };
  if (!["anytime", "morning", "evening"].includes(time_of_day) || !["days", "weekly"].includes(frequency)) return { error: "Choose a valid schedule." };
  if (frequency === "days" && days.length === 0) return { error: "Pick at least one day." };
  if (!Number.isInteger(weekly_target) || weekly_target < 1 || weekly_target > 7) return { error: "Choose 1 to 7 times a week." };
  return { data: { title, description, time_of_day, frequency, days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], weekly_target } };
}
