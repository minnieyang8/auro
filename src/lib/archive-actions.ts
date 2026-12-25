"use server";
import { revalidatePath } from "next/cache";
import { KINDS, patchFor, parseSelection } from "@/lib/organise";
import { FAILED } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";

export async function bulkOrganise(form: FormData) {
  const change = String(form.get("change"));
  const patch = patchFor(change);
  if (!patch && change !== "delete") throw new Error("Unknown action.");
  const groups = parseSelection(form.getAll("item").map(String));
  const { supabase } = await requireUser();
  // Registry order puts tasks before series, so deleting both together works.
  for (const kind of Object.keys(KINDS) as (keyof typeof KINDS)[]) {
    const ids = groups[kind];
    if (!ids?.length) continue;
    const table = supabase.from(KINDS[kind].table);
    const { error } = patch ? await table.update(patch).in("id", ids)
      : kind === "series" ? await supabase.rpc("delete_series", { p_ids: ids, p_history: form.get("history") === "on" })
      : await table.delete().in("id", ids);
    if (error) throw new Error(FAILED);
  }
  revalidatePath("/auro", "layout");
}
