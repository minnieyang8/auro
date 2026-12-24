import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@/lib/organise";

export const FAILED = "Could not save. Check your connection and try again.";

export function formId(form: FormData, key = "id"): string {
  const value = String(form.get(key) ?? "");
  if (!isUuid(value)) throw new Error("Invalid item.");
  return value;
}

/** Update one row the user owns; false if nothing matched. */
export async function updateOwned(table: string, id: string, patch: object) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from(table).update(patch).eq("id", id).select("id");
  return !error && data.length === 1;
}
