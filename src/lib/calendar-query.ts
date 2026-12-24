import { buildEvents, type Sources } from "@/lib/calendar";
import { todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/supabase/server";

const TASK = "id, title, start_date, due_date, completed_at, hidden_at, archived_at, series_id, occurrence_date";
const LIMIT = 1000;

export async function loadEvents(from: string, to: string) {
  const { supabase, user } = await requireUser();
  const between = (col: string) => `and(${col}.gte.${from},${col}.lte.${to})`;
  const [settings, tasks, series, skips, goals, habits] = await Promise.all([
    supabase.from("user_settings").select("timezone").eq("user_id", user.id).maybeSingle(),
    supabase.from("tasks").select(TASK).or(`${between("due_date")},${between("start_date")},${between("occurrence_date")}`).limit(LIMIT),
    supabase.from("task_series").select("*").limit(LIMIT),
    supabase.from("series_skips").select("series_id, day").gte("day", from).lte("day", to).limit(LIMIT),
    supabase.from("goals").select("id, title, target_date, completed_at, hidden_at, archived_at, goal_milestones(id, title, done, due_date)").limit(LIMIT),
    supabase.from("habits").select("id, title, frequency, days, created_at, hidden_at, archived_at, habit_checkins(day)")
      .gte("habit_checkins.day", from).lte("habit_checkins.day", to).limit(100),
  ]);
  if (tasks.error || series.error || skips.error || goals.error || habits.error) throw new Error("Could not load your calendar.");
  const zone = settings.data?.timezone ?? "UTC";
  return buildEvents({
    tasks: tasks.data, series: series.data, skips: skips.data, goals: goals.data,
    habits: habits.data.map((h) => ({ ...h, created_on: todayIn(zone, new Date(h.created_at)) })),
  } as Sources, from, to);
}

/** Ids of hidden or archived series, whose open occurrences should leave everyday lists. */
export async function inactiveSeries(): Promise<string[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("task_series").select("id").or("hidden_at.not.is.null,archived_at.not.is.null");
  if (error) throw new Error("Could not load repeating tasks.");
  return data.map((s) => s.id);
}

export const excluding = (ids: string[]) => ids.length ? `completed_at.not.is.null,series_id.is.null,series_id.not.in.(${ids.join(",")})` : "series_id.is.null,series_id.not.is.null";
