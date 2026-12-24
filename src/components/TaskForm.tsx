"use client";
import { useSaveForm } from "@/components/useSaveForm";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { PRIORITIES, type Task } from "@/lib/tasks";

export function TaskForm({ action, task, goals, submit, keep, hidden }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  task?: Omit<Task, "id" | "series_id" | "occurrence_date" | "hidden_at" | "archived_at" | "goal_id"> & { id?: string; goal_id: string | null };
  /** Keep the typed values after saving. */
  keep?: boolean;
  hidden?: Record<string, string>;
  goals: { id: string; title: string }[];
  submit: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !task && !keep });
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2">
      {task?.id && <input type="hidden" name="id" value={task.id} />}
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="text-sm font-medium sm:col-span-2">Title<input className="field" name="title" required maxLength={200} defaultValue={task?.title} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea className="field" name="description" rows={3} maxLength={4000} defaultValue={task?.description} /></label>
      <label className="text-sm font-medium">Priority
        <select className="field capitalize" name="priority" defaultValue={task?.priority ?? "medium"}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Category<input className="field" name="category" maxLength={40} defaultValue={task?.category} /></label>
      <label className="text-sm font-medium">Start date<input className="field" type="date" name="start_date" defaultValue={task?.start_date ?? ""} /></label>
      <label className="text-sm font-medium">Due date<input className="field" type="date" name="due_date" defaultValue={task?.due_date ?? ""} /></label>
      <label className="text-sm font-medium sm:col-span-2">Tags, separated by commas<input className="field" name="tags" defaultValue={task?.tags.join(", ")} /></label>
      <label className="text-sm font-medium sm:col-span-2">Goal
        <select className="field" name="goal_id" defaultValue={task?.goal_id ?? ""}><option value="">No goal</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
      </label>
      <FormMessage state={state} />
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
