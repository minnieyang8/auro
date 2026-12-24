"use client";
import { useSaveForm } from "@/components/useSaveForm";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { DAY_NAMES, type Habit } from "@/lib/habits";

export function HabitForm({ action, habit, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>; habit?: Omit<Habit, "habit_checkins">; submit: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !habit });
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2">
      {habit && <input type="hidden" name="id" value={habit.id} />}
      <label className="text-sm font-medium sm:col-span-2">Habit<input className="field" name="title" required maxLength={200} defaultValue={habit?.title} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea className="field" name="description" rows={2} maxLength={2000} defaultValue={habit?.description} /></label>
      <label className="text-sm font-medium">Routine
        <select className="field" name="time_of_day" defaultValue={habit?.time_of_day ?? "anytime"}><option value="anytime">Any time</option><option value="morning">Morning</option><option value="evening">Evening</option></select>
      </label>
      <label className="text-sm font-medium">Schedule
        <select className="field" name="frequency" defaultValue={habit?.frequency ?? "days"}><option value="days">On chosen days</option><option value="weekly">A number of times a week</option></select>
      </label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Days, for “chosen days”</legend>
        <div className="flex flex-wrap gap-2">
          {DAY_NAMES.map((name, i) => <label key={name} className="chip gap-2"><input type="checkbox" name="days" value={i} defaultChecked={habit ? habit.days.includes(i) : true} />{name}</label>)}
        </div>
      </fieldset>
      <label className="text-sm font-medium sm:col-span-2">Times a week, for “a number of times”<input className="field" type="number" name="weekly_target" min={1} max={7} defaultValue={habit?.weekly_target ?? 3} /></label>
      <FormMessage state={state} />
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
