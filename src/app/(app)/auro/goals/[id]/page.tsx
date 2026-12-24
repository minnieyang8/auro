import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { notFound } from "next/navigation";
import { GoalForm } from "@/components/GoalForm";
import { ItemActions } from "@/components/ItemActions";
import { goalProgress, type Goal } from "@/lib/goals";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { addMilestone, changeMilestone, completeGoal, dateMilestone, updateGoal } from "../actions";

export const metadata = { title: "Goal" };

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const [goal, tasks] = await Promise.all([
    supabase.from("goals").select("*, goal_milestones(id, title, done, due_date)").eq("id", id).order("created_at", { referencedTable: "goal_milestones" }).maybeSingle(),
    supabase.from("tasks").select("id, title, completed_at").eq("goal_id", id).is("hidden_at", null).is("archived_at", null).order("created_at"),
  ]);
  if (goal.error || tasks.error) throw new Error("Could not load this goal.");
  if (!goal.data) notFound();
  const g = goal.data as Goal;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/goals" className="text-sm font-medium underline">All goals</Link>
      <form action={completeGoal} className="solid flex items-center justify-between gap-3 p-5">
        <input type="hidden" name="id" value={g.id} />
        <span className="font-semibold">{goalProgress(g)}% complete</span>
        <button className="btn" name="change" value={g.completed_at ? "reopen" : "complete"}>{g.completed_at ? "Reopen" : "Mark achieved"}</button>
      </form>
      <section className="solid p-5"><GoalForm key={g.id} action={updateGoal} goal={g} submit="Save changes" /></section>
      <section className="solid flex flex-col gap-2 p-5">
        <h2 className="font-semibold">Milestones</h2>
        {g.goal_milestones.map((m) => (
          <div key={m.id} className="flex flex-col gap-1">
          <form action={changeMilestone} className="flex items-center gap-3">
            <input type="hidden" name="id" value={m.id} />
            <button className="check" name="change" value={m.done ? "undone" : "done"} aria-label={`${m.done ? "Reopen" : "Complete"} ${m.title}`}>{m.done ? "✓" : ""}</button>
            <span className={`min-w-0 flex-1 break-words text-sm ${m.done ? "line-through opacity-60" : ""}`}>{m.title}</span>
            <ConfirmButton className="chip" name="change" value="delete" aria-label={`Delete ${m.title}`} message="Permanently delete this milestone?">Delete</ConfirmButton>
          </form>
          <form action={dateMilestone} className="flex gap-2 pl-14">
            <input type="hidden" name="id" value={m.id} />
            <input className="field" type="date" name="due_date" aria-label={`Date for ${m.title}`} key={m.due_date} defaultValue={m.due_date ?? ""} />
            <button className="chip">Set date</button>
          </form>
          </div>
        ))}
        <form action={addMilestone} className="flex flex-wrap gap-2 sm:flex-nowrap">
          <input type="hidden" name="goal_id" value={g.id} />
          <input className="field" name="title" maxLength={200} required aria-label="New milestone" placeholder="New milestone" />
          <input className="field" type="date" name="due_date" aria-label="New milestone date" />
          <button className="btn">Add</button>
        </form>
      </section>
      <section className="solid flex flex-col gap-2 p-5">
        <h2 className="font-semibold">Linked tasks</h2>
        {tasks.data.length === 0 && <p className="text-sm">None. Choose this goal when you add or edit a task.</p>}
        {tasks.data.map((t) => <Link key={t.id} href={`/auro/tasks/${t.id}`} className="text-sm underline">{t.completed_at ? "✓ " : ""}{t.title}</Link>)}
      </section>
      <ItemActions kind="goal" item={g} />
    </div>
  );
}
