"use server";
import { revalidatePath } from "next/cache";
import { parseNote } from "@/lib/notes";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";
import type { FormState } from "@/app/(auth)/actions";

export async function createNote(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseNote(form);
  if (!parsed.data) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("study_notes").insert(parsed.data);
  if (error) return { error: FAILED };
  revalidatePath("/dmitri", "layout");
  return { message: "Note saved." };
}

export async function updateNote(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseNote(form);
  if (!parsed.data) return { error: parsed.error };
  if (!(await updateOwned("study_notes", formId(form), parsed.data))) return { error: FAILED };
  revalidatePath("/dmitri", "layout");
  return { message: "Saved." };
}
