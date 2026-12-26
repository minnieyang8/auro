"use server";
import { revalidatePath } from "next/cache";
import { UNIT_KINDS } from "@/lib/notes";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";

const name = (form: FormData) => String(form.get("name") ?? "").trim().slice(0, 200);

export async function addUnit(form: FormData) {
  const kind = String(form.get("kind"));
  if (!Object.hasOwn(UNIT_KINDS, kind) || !name(form)) return;
  const parent_id = form.get("parent_id") ? formId(form, "parent_id") : null;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("academic_units").insert({ kind, name: name(form), parent_id });
  if (error) throw new Error(FAILED);
  revalidatePath("/dmitri", "layout");
}

export async function renameUnit(form: FormData) {
  if (!name(form)) return;
  if (!(await updateOwned("academic_units", formId(form), { name: name(form) }))) throw new Error(FAILED);
  revalidatePath("/dmitri", "layout");
}

/** The database rejects a parent at the wrong level or belonging to someone else. */
export async function moveUnit(form: FormData) {
  const parent_id = form.get("parent_id") ? formId(form, "parent_id") : null;
  if (!(await updateOwned("academic_units", formId(form), { parent_id }))) throw new Error(FAILED);
  revalidatePath("/dmitri", "layout");
}

export async function deleteUnit(form: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("academic_units").delete().eq("id", formId(form));
  if (error) throw new Error(FAILED);
  revalidatePath("/dmitri", "layout");
}
