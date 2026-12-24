"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import { PRIORITIES, type Task } from "@/lib/tasks";

export function TaskForm({ action, task, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  task?: Task;
  submit: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {task && <input type="hidden" name="id" value={task.id} />}
      <label className="text-sm font-medium sm:col-span-2">Title<input className="field" name="title" required maxLength={200} defaultValue={task?.title} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea className="field" name="description" rows={3} maxLength={4000} defaultValue={task?.description} /></label>
      <label className="text-sm font-medium">Priority
        <select className="field capitalize" name="priority" defaultValue={task?.priority ?? "medium"}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Category<input className="field" name="category" maxLength={40} defaultValue={task?.category} /></label>
      <label className="text-sm font-medium">Start date<input className="field" type="date" name="start_date" defaultValue={task?.start_date ?? ""} /></label>
      <label className="text-sm font-medium">Due date<input className="field" type="date" name="due_date" defaultValue={task?.due_date ?? ""} /></label>
      <label className="text-sm font-medium sm:col-span-2">Tags, separated by commas<input className="field" name="tags" defaultValue={task?.tags.join(", ")} /></label>
      {state.error && <p role="alert" className="text-sm font-medium text-red-800 sm:col-span-2">{state.error}</p>}
      {state.message && <p role="status" className="text-sm font-medium sm:col-span-2">{state.message}</p>}
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
