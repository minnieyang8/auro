"use client";
import { useSaveForm } from "@/components/useSaveForm";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { HORIZONS, type Goal } from "@/lib/goals";

export function GoalForm({ action, goal, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>; goal?: Goal; submit: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !goal });
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2">
      {goal && <input type="hidden" name="id" value={goal.id} />}
      <label className="text-sm font-medium sm:col-span-2">Goal<input className="field" name="title" required maxLength={200} defaultValue={goal?.title} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea className="field" name="description" rows={3} maxLength={4000} defaultValue={goal?.description} /></label>
      <label className="text-sm font-medium">Type
        <select className="field" name="horizon" defaultValue={goal?.horizon ?? "short"}>{Object.entries(HORIZONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Category<input className="field" name="category" maxLength={40} defaultValue={goal?.category} /></label>
      <label className="text-sm font-medium">Target date<input className="field" type="date" name="target_date" defaultValue={goal?.target_date ?? ""} /></label>
      <label className="text-sm font-medium">Progress %, if no milestones<input className="field" type="number" name="progress" min={0} max={100} defaultValue={goal?.progress ?? 0} /></label>
      <label className="text-sm font-medium sm:col-span-2">Notes and reflections<textarea className="field" name="reflections" rows={4} maxLength={8000} defaultValue={goal?.reflections} /></label>
      <FormMessage state={state} />
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
