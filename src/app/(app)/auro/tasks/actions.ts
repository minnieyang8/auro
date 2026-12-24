"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid, parseTask } from "@/lib/tasks";
import type { FormState } from "@/app/(auth)/actions";

const FAILED = "Could not save. Check your connection and try again.";

function id(form: FormData, key = "id"): string {
  const value = String(form.get(key) ?? "");
  if (!isUuid(value)) throw new Error("Invalid item.");
  return value;
}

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
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("tasks").update(parsed.data).eq("id", id(form)).select("id");
  if (error || !data?.length) return { error: FAILED };
  revalidatePath("/auro", "layout");
  return { message: "Saved." };
}

const CHANGES = {
  complete: () => ({ completed_at: new Date().toISOString() }),
  reopen: () => ({ completed_at: null }),
  hide: () => ({ hidden_at: new Date().toISOString() }),
  unhide: () => ({ hidden_at: null }),
  archive: () => ({ archived_at: new Date().toISOString() }),
  restore: () => ({ archived_at: null, hidden_at: null }),
} as const;

export async function changeTask(form: FormData) {
  const change = CHANGES[String(form.get("change")) as keyof typeof CHANGES];
  if (!change) throw new Error("Unknown action.");
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("tasks").update(change()).eq("id", id(form)).select("id");
  if (error || !data?.length) throw new Error(FAILED);
  revalidatePath("/auro", "layout");
}

export async function deleteTask(form: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").delete().eq("id", id(form));
  if (error) throw new Error(FAILED);
  revalidatePath("/auro", "layout");
  redirect("/auro/tasks");
}

export async function addSubtask(form: FormData) {
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  if (!title) return;
  const task_id = id(form, "task_id");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("subtasks").insert({ task_id, title });
  if (error) throw new Error(FAILED);
  revalidatePath(`/auro/tasks/${task_id}`);
}

export async function changeSubtask(form: FormData) {
  const { supabase } = await requireUser();
  const table = supabase.from("subtasks");
  const query = form.get("change") === "delete" ? table.delete() : table.update({ done: form.get("change") === "done" });
  const { error } = await query.eq("id", id(form));
  if (error) throw new Error(FAILED);
  revalidatePath(`/auro/tasks/${id(form, "task_id")}`);
}
