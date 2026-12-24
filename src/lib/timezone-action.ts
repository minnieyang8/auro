"use server";
import { revalidatePath } from "next/cache";
import { isTimeZone } from "@/lib/dates";
import { requireUser } from "@/lib/supabase/server";

export async function saveTimezone(timezone: string) {
  if (!isTimeZone(timezone)) return;
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("user_settings").update({ timezone }).eq("user_id", user.id);
  if (!error) revalidatePath("/", "layout");
}
