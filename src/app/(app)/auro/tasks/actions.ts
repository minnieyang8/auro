"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { parseTask } from "@/lib/tasks";
import type { FormState } from "@/app/(auth)/actions";

export async function createTask(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseTask(form);
  if ("error" in parsed) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").insert(parsed.data);
  if (error) return { error: FAILED };
  revalidatePath("/auro", "layout");
  return { message: "Task added." };
}

export async function updateTask(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseTask(form);
  if ("error" in parsed) return { error: parsed.error };
  if (!(await updateOwned("tasks", formId(form), { ...parsed.data, edited: true }))) return { error: FAILED };
  revalidatePath("/auro", "layout");
  return { message: "Saved." };
}

export async function completeTask(form: FormData) {
  const completed_at = form.get("change") === "complete" ? new Date().toISOString() : null;
  if (!(await updateOwned("tasks", formId(form), { completed_at }))) throw new Error(FAILED);
  revalidatePath("/auro", "layout");
}

export async function addSubtask(form: FormData) {
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  if (!title) return;
  const task_id = formId(form, "task_id");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("subtasks").insert({ task_id, title });
  if (error) throw new Error(FAILED);
  revalidatePath(`/auro/tasks/${task_id}`);
}

export async function changeSubtask(form: FormData) {
  const { supabase } = await requireUser();
  const table = supabase.from("subtasks");
  const query = form.get("change") === "delete" ? table.delete() : table.update({ done: form.get("change") === "done" });
  const { error } = await query.eq("id", formId(form));
  if (error) throw new Error(FAILED);
  revalidatePath(`/auro/tasks/${formId(form, "task_id")}`);
}
