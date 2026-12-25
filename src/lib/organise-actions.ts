"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { KINDS, patchFor, type Kind } from "@/lib/organise";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";

function kindOf(form: FormData) {
  const kind = String(form.get("kind"));
  if (!Object.hasOwn(KINDS, kind)) throw new Error("Unknown item.");
  return KINDS[kind as Kind];
}

export async function organiseItem(form: FormData) {
  const patch = patchFor(String(form.get("change")));
  if (!patch) throw new Error("Unknown action.");
  if (!(await updateOwned(kindOf(form).table, formId(form), patch))) throw new Error(FAILED);
  revalidatePath("/auro", "layout");
}

export async function deleteItem(form: FormData) {
  const { table, path } = kindOf(form);
  const { supabase } = await requireUser();
  const id = formId(form);
  const { error } = table === "task_series"
    ? await supabase.rpc("delete_series", { p_ids: [id], p_history: form.get("history") === "1" })
    : await supabase.from(table).delete().eq("id", id);
  if (error) throw new Error(FAILED);
  revalidatePath("/auro", "layout");
  redirect(path);
}
