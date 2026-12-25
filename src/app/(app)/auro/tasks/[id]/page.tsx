import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { notFound } from "next/navigation";
import { ItemActions } from "@/components/ItemActions";
import { TaskForm } from "@/components/TaskForm";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { type Task } from "@/lib/tasks";
import { addSubtask, changeSubtask, updateTask } from "../actions";

export const metadata = { title: "Task" };

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const [task, subtasks, goals] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("subtasks").select("id, title, done").eq("task_id", id).order("created_at"),
    supabase.from("goals").select("id, title, hidden_at, archived_at").order("title"),
  ]);
  if (task.error || subtasks.error || goals.error) throw new Error("Could not load this task.");
  if (!task.data) notFound();
  const t = task.data as Task;
  // Keep the current link selectable even if that goal is now hidden or archived.
  const choices = goals.data.filter((g) => g.id === t.goal_id || (!g.hidden_at && !g.archived_at));
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/tasks" className="text-sm font-medium underline">All tasks</Link>
      {t.series_id && (
        <p className="solid flex flex-wrap items-center gap-2 p-4 text-sm">
          <span className="min-w-0 flex-1">This is <strong>one occurrence</strong> ({t.occurrence_date}) of a repeating task. Changes and deletion here affect only this one.</span>
          <Link href={`/auro/repeating/${t.series_id}?from=${t.occurrence_date}`} className="chip">Edit this and future</Link>
          <Link href={`/auro/repeating/${t.series_id}`} className="chip">Edit whole series</Link>
        </p>
      )}
      <section className="solid p-5"><TaskForm key={t.id} action={updateTask} task={t} goals={choices} submit="Save changes" /></section>
      <section className="solid flex flex-col gap-2 p-5">
        <h2 className="font-semibold">Subtasks</h2>
        {subtasks.data.map((s) => (
          <form key={s.id} action={changeSubtask} className="flex items-center gap-3">
            <input type="hidden" name="id" value={s.id} /><input type="hidden" name="task_id" value={t.id} />
            <button className="check" name="change" value={s.done ? "undone" : "done"} aria-label={`${s.done ? "Reopen" : "Complete"} ${s.title}`}>{s.done ? "✓" : ""}</button>
            <span className={`min-w-0 flex-1 break-words text-sm ${s.done ? "line-through opacity-60" : ""}`}>{s.title}</span>
            <ConfirmButton className="chip" name="change" value="delete" aria-label={`Delete ${s.title}`} message="Permanently delete this subtask?">Delete</ConfirmButton>
          </form>
        ))}
        <form action={addSubtask} className="flex gap-2">
          <input type="hidden" name="task_id" value={t.id} />
          <input className="field" name="title" maxLength={200} required aria-label="New subtask" placeholder="New subtask" />
          <button className="btn">Add</button>
        </form>
      </section>
      <ItemActions kind="task" item={t} />
    </div>
  );
}
