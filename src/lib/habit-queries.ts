import { addDays } from "@/lib/dates";
import { HISTORY_DAYS } from "@/lib/habits";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Habits with their recent check-ins, newest first. Not async: awaiting a query builder would run it. */
export function habitQuery(supabase: Client, today: string) {
  return supabase.from("habits").select("*, habit_checkins(day)")
    .gte("habit_checkins.day", addDays(today, -HISTORY_DAYS))
    .order("day", { referencedTable: "habit_checkins", ascending: false });
}
