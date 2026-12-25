"use server";
import { revalidatePath } from "next/cache";
import { parseEntry } from "@/lib/journal";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";
import type { FormState } from "@/app/(auth)/actions";

export async function createEntry(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseEntry(form);
  if (!parsed.data) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("journal_entries").insert(parsed.data);
  if (error) return { error: FAILED };
  revalidatePath("/auro", "layout");
  return { message: "Entry saved." };
}

export async function updateEntry(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseEntry(form);
  if (!parsed.data) return { error: parsed.error };
  if (!(await updateOwned("journal_entries", formId(form), parsed.data))) return { error: FAILED };
  revalidatePath("/auro", "layout");
  return { message: "Saved." };
}
