import { parseDate } from "./dates.ts";

export const HORIZONS = { short: "Short-term", long: "Long-term", resolution: "Yearly resolution" } as const;
export type Horizon = keyof typeof HORIZONS;
export type Goal = {
  id: string; title: string; description: string; reflections: string; category: string; horizon: Horizon;
  target_date: string | null; progress: number; completed_at: string | null; hidden_at: string | null; archived_at: string | null;
  goal_milestones: { id: string; title: string; done: boolean; due_date?: string | null }[];
};

/** Milestones decide progress when there are any; otherwise the manual figure does. */
export function goalProgress(g: Pick<Goal, "progress" | "completed_at" | "goal_milestones">): number {
  if (g.completed_at) return 100;
  const all = g.goal_milestones;
  return all.length ? Math.round((all.filter((m) => m.done).length / all.length) * 100) : g.progress;
}

export function parseGoal(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title"), description = text("description"), reflections = text("reflections"), category = text("category");
  const horizon = text("horizon") || "short", target_date = parseDate(text("target_date"));
  const progress = Number(text("progress") || 0);
  if (!title || title.length > 200) return { error: "Give the goal a title of up to 200 characters." };
  if (description.length > 4000 || reflections.length > 8000 || category.length > 40) return { error: "One of the fields is too long." };
  if (!Object.hasOwn(HORIZONS, horizon)) return { error: "Choose a goal type." };
  if (target_date === undefined) return { error: "Enter a valid date." };
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) return { error: "Progress is a number from 0 to 100." };
  return { data: { title, description, reflections, category, horizon, target_date, progress } };
}
