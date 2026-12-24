"use server";
import { revalidatePath } from "next/cache";
import { parseDate } from "@/lib/dates";
import { parseGoal } from "@/lib/goals";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";
import type { FormState } from "@/app/(auth)/actions";

const refresh = () => revalidatePath("/auro", "layout");

export async function createGoal(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseGoal(form);
  if ("error" in parsed) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("goals").insert(parsed.data);
  if (error) return { error: FAILED };
  refresh();
  return { message: "Goal added." };
}

export async function updateGoal(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseGoal(form);
  if ("error" in parsed) return { error: parsed.error };
  if (!(await updateOwned("goals", formId(form), parsed.data))) return { error: FAILED };
  refresh();
  return { message: "Saved." };
}

export async function completeGoal(form: FormData) {
  const completed_at = form.get("change") === "complete" ? new Date().toISOString() : null;
  if (!(await updateOwned("goals", formId(form), { completed_at }))) throw new Error(FAILED);
  refresh();
}

export async function addMilestone(form: FormData) {
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  const due_date = parseDate(String(form.get("due_date") ?? ""));
  if (!title || due_date === undefined) return;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("goal_milestones").insert({ goal_id: formId(form, "goal_id"), title, due_date });
  if (error) throw new Error(FAILED);
  refresh();
}

export async function changeMilestone(form: FormData) {
  const { supabase } = await requireUser();
  const table = supabase.from("goal_milestones");
  const query = form.get("change") === "delete" ? table.delete() : table.update({ done: form.get("change") === "done" });
  const { error } = await query.eq("id", formId(form));
  if (error) throw new Error(FAILED);
  refresh();
}

export async function dateMilestone(form: FormData) {
  const due_date = parseDate(String(form.get("due_date") ?? ""));
  if (due_date === undefined) return;
  if (!(await updateOwned("goal_milestones", formId(form), { due_date }))) throw new Error(FAILED);
  refresh();
}
