import type { Unit } from "@/lib/notes";
import { requireUser } from "@/lib/supabase/server";

export async function loadUnits(): Promise<Unit[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("academic_units").select("id, kind, name, parent_id").limit(1000);
  if (error) throw new Error("Could not load your courses.");
  return data as Unit[];
}
