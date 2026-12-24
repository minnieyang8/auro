import Link from "next/link";
import { notFound } from "next/navigation";
import { HabitForm } from "@/components/HabitForm";
import { ItemActions } from "@/components/ItemActions";
import { addDays, weekday } from "@/lib/dates";
import { habitQuery } from "@/lib/habit-queries";
import { DAY_NAMES, streaks, type Habit } from "@/lib/habits";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { checkIn, updateHabit } from "../actions";

export const metadata = { title: "Habit" };

export default async function HabitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const today = await userToday();
  const { data, error } = await habitQuery(supabase, today).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this habit.");
  if (!data) notFound();
  const h = data as Habit;
  const done = new Set(h.habit_checkins.map((c) => c.day));
  const s = streaks(h, [...done], today);
  const last30 = [...done].filter((d) => d > addDays(today, -30) && d <= today).length;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/habits" className="text-sm font-medium underline">All habits</Link>
      <section className="solid p-5">
        <h2 className="font-semibold">Statistics</h2>
        <p className="text-sm">{`Current streak ${s.current} · Best ${s.best} (${s.unit}s) · ${last30} check-ins in the last 30 days`}</p>
        <h2 className="mt-3 font-semibold">Last 7 days</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => (
            <form key={day} action={checkIn}>
              <input type="hidden" name="habit_id" value={h.id} /><input type="hidden" name="day" value={day} />
              <button className="chip" name="change" value={done.has(day) ? "undo" : "do"} disabled={!!h.archived_at} aria-pressed={done.has(day)} aria-label={`${done.has(day) ? "Undo" : "Check in"} ${day}`}>
                {done.has(day) ? "✓ " : ""}{DAY_NAMES[weekday(day)]} {Number(day.slice(8))}
              </button>
            </form>
          ))}
        </div>
      </section>
      <section className="solid p-5"><HabitForm key={h.id} action={updateHabit} habit={h} submit="Save changes" /></section>
      <ItemActions kind="habit" item={h} />
    </div>
  );
}
