import Link from "next/link";
import { notFound } from "next/navigation";
import { TaskActions } from "@/components/TaskActions";
import { TaskForm } from "@/components/TaskForm";
import { requireUser } from "@/lib/supabase/server";
import { isUuid, type Task } from "@/lib/tasks";
import { addSubtask, changeSubtask, updateTask } from "../actions";

export const metadata = { title: "Task" };

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const [task, subtasks] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("subtasks").select("id, title, done").eq("task_id", id).order("created_at"),
  ]);
  if (task.error || subtasks.error) throw new Error("Could not load this task.");
  if (!task.data) notFound();
  const t = task.data as Task;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/tasks" className="text-sm font-medium underline">All tasks</Link>
      <section className="solid p-5"><TaskForm key={t.id} action={updateTask} task={t} submit="Save changes" /></section>
      <section className="solid flex flex-col gap-2 p-5">
        <h2 className="font-semibold">Subtasks</h2>
        {subtasks.data.map((s) => (
          <form key={s.id} action={changeSubtask} className="flex items-center gap-3">
            <input type="hidden" name="id" value={s.id} /><input type="hidden" name="task_id" value={t.id} />
            <button className="check" name="change" value={s.done ? "undone" : "done"} aria-label={`${s.done ? "Reopen" : "Complete"} ${s.title}`}>{s.done ? "✓" : ""}</button>
            <span className={`min-w-0 flex-1 break-words text-sm ${s.done ? "line-through opacity-60" : ""}`}>{s.title}</span>
            <button className="chip" name="change" value="delete" aria-label={`Delete ${s.title}`}>Delete</button>
          </form>
        ))}
        <form action={addSubtask} className="flex gap-2">
          <input type="hidden" name="task_id" value={t.id} />
          <input className="field" name="title" maxLength={200} required aria-label="New subtask" placeholder="New subtask" />
          <button className="btn">Add</button>
        </form>
      </section>
      <TaskActions task={t} />
    </div>
  );
}
