"use client";
import { useState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { useSaveForm } from "@/components/useSaveForm";
import { DAY_NAMES } from "@/lib/habits";
import { REPEATS, repeatOf, type Series } from "@/lib/series";
import { PRIORITIES } from "@/lib/tasks";

export function SeriesForm({ action, series, goals, today, submit, from }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  series?: Series;
  goals: { id: string; title: string }[];
  today: string;
  submit: string;
  /** Set for a "this and future" edit. */
  from?: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !series });
  const [repeat, setRepeat] = useState<string>(series ? repeatOf(series) : "daily");
  const [unit, setUnit] = useState<string>(series?.frequency ?? "daily");
  const showDays = repeat === "days" || (repeat === "custom" && unit === "weekly");
  return (
    <form {...form} onReset={() => { setRepeat("daily"); setUnit("daily"); }} className="grid gap-3 sm:grid-cols-2">
      {series && <input type="hidden" name="id" value={series.id} />}
      {from && <input type="hidden" name="from" value={from} />}
      <label className="text-sm font-medium sm:col-span-2">Title<input className="field" name="title" required maxLength={200} defaultValue={series?.title} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea className="field" name="description" rows={2} maxLength={4000} defaultValue={series?.description} /></label>
      <label className="text-sm font-medium">Repeats
        <select className="field" name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>{Object.entries(REPEATS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      {repeat === "custom" && (
        <div className="flex gap-2">
          <label className="text-sm font-medium">Every<input className="field" type="number" name="every" min={1} max={365} defaultValue={series?.every ?? 2} /></label>
          <label className="flex-1 text-sm font-medium">Unit
            <select className="field" name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="daily">days</option><option value="weekly">weeks</option><option value="monthly">months</option></select>
          </label>
        </div>
      )}
      {showDays && (
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium">Weekdays</legend>
          <div className="flex flex-wrap gap-2">
            {DAY_NAMES.map((name, i) => <label key={name} className="chip gap-2"><input type="checkbox" name="weekdays" value={i} defaultChecked={series?.weekdays.includes(i)} />{name}</label>)}
          </div>
        </fieldset>
      )}
      <label className="text-sm font-medium">First date<input className="field" type="date" name="start_date" required min={from} defaultValue={from ?? series?.start_date ?? today} /></label>
      <label className="text-sm font-medium">Ends, optional<input className="field" type="date" name="end_date" defaultValue={series?.end_date ?? ""} /></label>
      <label className="text-sm font-medium">Priority
        <select className="field capitalize" name="priority" defaultValue={series?.priority ?? "medium"}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Category<input className="field" name="category" maxLength={40} defaultValue={series?.category} /></label>
      <label className="text-sm font-medium">Tags, separated by commas<input className="field" name="tags" defaultValue={series?.tags.join(", ")} /></label>
      <label className="text-sm font-medium">Goal
        <select className="field" name="goal_id" defaultValue={series?.goal_id ?? ""}><option value="">No goal</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
      </label>
      {repeat === "monthly" && <p className="text-xs sm:col-span-2">Months without that date use their last day.</p>}
      <FormMessage state={state} />
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
