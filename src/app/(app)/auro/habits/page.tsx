import { HabitForm } from "@/components/HabitForm";
import { HabitRow } from "@/components/HabitRow";
import { ItemActions } from "@/components/ItemActions";
import { ViewTabs } from "@/components/ViewTabs";
import { habitQuery } from "@/lib/habit-queries";
import type { Habit } from "@/lib/habits";
import { applyView, toView } from "@/lib/organise";
import { likePattern } from "@/lib/tasks";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { createHabit } from "./actions";

export const metadata = { title: "Habits" };

const ROUTINES = ["", "morning", "evening", "anytime"];

export default async function Habits({ searchParams }: { searchParams: Promise<{ view?: string; q?: string; routine?: string }> }) {
  const params = await searchParams;
  const view = toView(params.view);
  const routine = ROUTINES.includes(params.routine ?? "") ? params.routine ?? "" : "";
  const { supabase } = await requireUser();
  const today = await userToday();
  let query = applyView(habitQuery(supabase, today), view);
  if (routine) query = query.eq("time_of_day", routine);
  if (params.q) query = query.ilike("title", likePattern(params.q.slice(0, 100)));
  const { data, error } = await query.order("created_at").limit(100);
  if (error) throw new Error("Could not load habits.");
  const habits = data as Habit[];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Habits</h1>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New habit</summary>
        <div className="mt-4"><HabitForm action={createHabit} submit="Add habit" /></div>
      </details>
      <ViewTabs view={view} href={(v) => `/auro/habits?view=${v}`} />
      <form className="solid grid gap-2 p-3 sm:grid-cols-4" action="/auro/habits" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search habits" aria-label="Search habits" defaultValue={params.q} />
        <select className="field" name="routine" aria-label="Routine" defaultValue={routine}><option value="">All routines</option><option value="morning">Morning</option><option value="evening">Evening</option><option value="anytime">Any time</option></select>
        <button className="btn">Apply</button>
      </form>
      {habits.length === 0 && <p className="solid p-5 text-sm">No habits match.</p>}
      {habits.map((h) => (
        <article key={h.id} className="solid flex flex-col gap-3 p-4">
          <HabitRow habit={h} today={today} />
          <ItemActions kind="habit" item={h} />
        </article>
      ))}
    </div>
  );
}
