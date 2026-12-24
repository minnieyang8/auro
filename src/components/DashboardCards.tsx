import Link from "next/link";
import { GoalSummary } from "@/components/GoalSummary";
import { HabitRow } from "@/components/HabitRow";
import type { Goal } from "@/lib/goals";
import { habitQuery } from "@/lib/habit-queries";
import { dueToday, type Habit } from "@/lib/habits";
import { applyView } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";

export async function GoalsCard() {
  const { supabase } = await requireUser();
  const { data, error } = await applyView(supabase.from("goals").select("*, goal_milestones(id, title, done)"), "active")
    .is("completed_at", null).order("target_date", { nullsFirst: false }).limit(3);
  if (error) throw new Error("Could not load your goals.");
  return (
    <section className="glass flex flex-col gap-2 p-5">
      <h2 className="font-semibold">Goals</h2>
      {data.length === 0 && <p className="text-sm">No goals in progress.</p>}
      {(data as Goal[]).map((g) => <div key={g.id} className="solid p-3 text-sm"><GoalSummary goal={g} /></div>)}
      <Link href="/auro/goals" className="btn flex items-center justify-center">Manage goals</Link>
    </section>
  );
}

export async function HabitsCard() {
  const { supabase } = await requireUser();
  const today = await userToday();
  const { data, error } = await applyView(habitQuery(supabase, today), "active").order("created_at").limit(100);
  if (error) throw new Error("Could not load your habits.");
  const due = (data as Habit[]).filter((h) => dueToday(h, h.habit_checkins.map((c) => c.day), today));
  return (
    <section className="glass flex flex-col gap-2 p-5">
      <h2 className="font-semibold">Habits today</h2>
      {due.length === 0 && <p className="text-sm">Nothing due today.</p>}
      {due.map((h) => <div key={h.id} className="solid p-3"><HabitRow habit={h} today={today} /></div>)}
      <Link href="/auro/habits" className="btn flex items-center justify-center">Manage habits</Link>
    </section>
  );
}
