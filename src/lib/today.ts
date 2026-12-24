import { todayIn } from "@/lib/dates";
import { requireUser } from "@/lib/supabase/server";

export async function userToday() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("user_settings").select("timezone").eq("user_id", user.id).maybeSingle();
  return todayIn(data?.timezone ?? "UTC");
}
