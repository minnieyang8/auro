import { requireUser } from "@/lib/supabase/server";

/** Goals that can be picked: the active ones, plus the one already linked. */
export async function goalChoices(current?: string | null) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("goals").select("id, title, hidden_at, archived_at").order("title");
  if (error) throw new Error("Could not load goals.");
  return data.filter((g) => g.id === current || (!g.hidden_at && !g.archived_at));
}
