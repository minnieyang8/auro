import { changeTask, deleteTask } from "@/app/(app)/auro/tasks/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import type { Task } from "@/lib/tasks";

export function TaskActions({ task }: { task: Task }) {
  const changes = [
    task.archived_at ? ["restore", "Restore"] : ["archive", "Archive"],
    ...(task.archived_at ? [] : [task.hidden_at ? ["unhide", "Unhide"] : ["hide", "Hide"]]),
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {changes.map(([change, label]) => (
        <form key={change} action={changeTask}>
          <input type="hidden" name="id" value={task.id} />
          <button className="chip" name="change" value={change}>{label}</button>
        </form>
      ))}
      <form action={deleteTask}>
        <input type="hidden" name="id" value={task.id} />
        <ConfirmButton className="chip text-red-800" message="Permanently delete this task and its subtasks? This cannot be undone.">Delete</ConfirmButton>
      </form>
    </div>
  );
}
