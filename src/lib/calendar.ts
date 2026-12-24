import { addDays, weekday, weekStart } from "./dates.ts";
import { occurrences } from "./recurrence.ts";
import type { Series } from "./series.ts";

export const MODES = ["day", "week", "month"] as const;
export type Mode = (typeof MODES)[number];

export function range(mode: Mode, date: string): { from: string; to: string } {
  if (mode === "day") return { from: date, to: date };
  if (mode === "week") return { from: weekStart(date), to: addDays(weekStart(date), 6) };
  const first = `${date.slice(0, 7)}-01`;
  const last = addDays(shift("month", first, 1), -1);
  return { from: weekStart(first), to: addDays(weekStart(last), 6) };
}

/** The date one step before or after. Months move to the 1st so short months are never skipped. */
export function shift(mode: Mode, date: string, by: 1 | -1): string {
  if (mode !== "month") return addDays(date, by * (mode === "week" ? 7 : 1));
  return new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1 + by, 1)).toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};

type Flags = { hidden_at: string | null; archived_at: string | null };
const visible = (x: Flags) => !x.hidden_at && !x.archived_at;

export type Sources = {
  tasks: (Flags & { id: string; title: string; start_date: string | null; due_date: string | null; completed_at: string | null; series_id: string | null; occurrence_date: string | null })[];
  series: Series[];
  skips: { series_id: string; day: string }[];
  goals: (Flags & { id: string; title: string; target_date: string | null; completed_at: string | null; goal_milestones: { id: string; title: string; done: boolean; due_date: string | null }[] })[];
  habits: (Flags & { id: string; title: string; frequency: "days" | "weekly"; days: number[]; created_on: string; habit_checkins: { day: string }[] })[];
};

export type Event = {
  key: string; day: string; kind: "task" | "repeat" | "start" | "goal" | "milestone" | "habit";
  title: string; href: string; done: boolean;
  /** Set when the item can be completed from the calendar. */
  task_id?: string; series_id?: string; habit_id?: string;
};

/** Turns real records into dated entries. Nothing here is stored. */
export function buildEvents(s: Sources, from: string, to: string): Event[] {
  const events: Event[] = [];
  const inRange = (d: string | null): d is string => !!d && d >= from && d <= to;
  const add = (e: Event) => events.push(e);
  const series = new Map(s.series.map((x) => [x.id, x]));

  for (const t of s.tasks) {
    const parent = t.series_id ? series.get(t.series_id) : undefined;
    // An archived series keeps its completed occurrences as history.
    if (!visible(t) || (parent && !visible(parent) && !t.completed_at)) continue;
    const base = { title: t.title, href: `/auro/tasks/${t.id}`, done: !!t.completed_at, task_id: t.id };
    const day = t.due_date ?? t.occurrence_date;
    if (inRange(day)) add({ ...base, key: `task-${t.id}`, day, kind: t.series_id ? "repeat" : "task" });
    if (inRange(t.start_date) && t.start_date !== day) add({ ...base, key: `start-${t.id}`, day: t.start_date, kind: "start" });
  }

  // A date that has a task row, or was removed, is not calculated again.
  const taken = new Set([...s.tasks.map((t) => `${t.series_id} ${t.occurrence_date}`), ...s.skips.map((k) => `${k.series_id} ${k.day}`)]);
  for (const x of s.series.filter(visible)) {
    for (const day of occurrences(x, from, to)) {
      if (!taken.has(`${x.id} ${day}`)) add({ key: `series-${x.id}-${day}`, day, kind: "repeat", title: x.title, href: `/auro/repeating/${x.id}/${day}`, done: false, series_id: x.id });
    }
  }

  for (const g of s.goals.filter(visible)) {
    const href = `/auro/goals/${g.id}`;
    if (inRange(g.target_date)) add({ key: `goal-${g.id}`, day: g.target_date, kind: "goal", title: g.title, href, done: !!g.completed_at });
    for (const m of g.goal_milestones) {
      if (inRange(m.due_date)) add({ key: `milestone-${m.id}`, day: m.due_date, kind: "milestone", title: m.title, href, done: m.done });
    }
  }

  for (const h of s.habits.filter(visible)) {
    const done = new Set(h.habit_checkins.map((c) => c.day));
    for (const day of daysBetween(from, to)) {
      // Weekly-target habits have no fixed day, so only their check-ins appear.
      const scheduled = h.frequency === "days" && day >= h.created_on && h.days.includes(weekday(day));
      if (scheduled || done.has(day)) add({ key: `habit-${h.id}-${day}`, day, kind: "habit", title: h.title, href: `/auro/habits/${h.id}`, done: done.has(day), habit_id: h.id });
    }
  }

  const order = { task: 0, repeat: 0, start: 1, milestone: 2, goal: 3, habit: 4 };
  return events.sort((a, b) => a.day.localeCompare(b.day) || order[a.kind] - order[b.kind] || a.title.localeCompare(b.title));
}
