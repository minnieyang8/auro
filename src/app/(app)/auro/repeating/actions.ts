"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseDate } from "@/lib/dates";
import { occursOn } from "@/lib/recurrence";
import { parseSeries, type Series } from "@/lib/series";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";
import { parseTask } from "@/lib/tasks";
import type { FormState } from "@/app/(auth)/actions";

const refresh = () => revalidatePath("/auro", "layout");

export async function createSeries(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseSeries(form);
  if (!parsed.data) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("task_series").insert(parsed.data);
  if (error) return { error: FAILED };
  refresh();
  return { message: "Repeating task added." };
}

/** Changes the whole series. Completed or individually edited occurrences keep their own details. */
export async function updateSeries(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseSeries(form);
  if (!parsed.data) return { error: parsed.error };
  const id = formId(form);
  if (!(await updateOwned("task_series", id, parsed.data))) return { error: FAILED };
  const { title, description, priority, category, tags, goal_id } = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").update({ title, description, priority, category, tags, goal_id })
    .eq("series_id", id).eq("edited", false).is("completed_at", null);
  if (error) return { error: FAILED };
  refresh();
  return { message: "Series saved." };
}

/** The series and date from a form, checked against the rule. */
async function occurrence(form: FormData) {
  const series_id = formId(form, "series_id");
  const day = parseDate(String(form.get("day")));
  const { supabase } = await requireUser();
  const { data } = await supabase.from("task_series").select("*").eq("id", series_id).maybeSingle();
  if (!day || !data || !occursOn(data as Series, day)) throw new Error("That date isn't part of this series.");
  return { supabase, series: data as Series, day };
}

/** Creates the task row for one date, or returns the existing one. */
async function materialise(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], s: Series, day: string) {
  const { title, description, priority, category, tags, goal_id } = s;
  const { error } = await supabase.from("tasks").upsert(
    { title, description, priority, category, tags, goal_id, series_id: s.id, occurrence_date: day, due_date: day },
    { onConflict: "series_id,occurrence_date", ignoreDuplicates: true },
  );
  if (error) throw new Error(FAILED);
  const row = await supabase.from("tasks").select("id").eq("series_id", s.id).eq("occurrence_date", day).single();
  if (row.error) throw new Error(FAILED);
  return row.data.id as string;
}

export async function completeOccurrence(form: FormData) {
  const { supabase, series, day } = await occurrence(form);
  const id = await materialise(supabase, series, day);
  if (!(await updateOwned("tasks", id, { completed_at: new Date().toISOString() }))) throw new Error(FAILED);
  refresh();
}

export async function saveOccurrence(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseTask(form);
  if ("error" in parsed) return { error: parsed.error };
  const { supabase, series, day } = await occurrence(form);
  const id = await materialise(supabase, series, day);
  if (!(await updateOwned("tasks", id, { ...parsed.data, edited: true }))) return { error: FAILED };
  refresh();
  redirect(`/auro/tasks/${id}`);
}

export async function skipOccurrence(form: FormData) {
  const { supabase, series, day } = await occurrence(form);
  const { error } = await supabase.from("series_skips").upsert({ series_id: series.id, day }, { onConflict: "series_id,day", ignoreDuplicates: true });
  if (error) throw new Error(FAILED);
  refresh();
  redirect("/auro/calendar");
}
