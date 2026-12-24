"use server";
import { revalidatePath } from "next/cache";
import { addDays, parseDate } from "@/lib/dates";
import { parseHabit } from "@/lib/habits";
import { FAILED, formId, updateOwned } from "@/lib/server-actions";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import type { FormState } from "@/app/(auth)/actions";

const refresh = () => revalidatePath("/auro", "layout");

export async function createHabit(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseHabit(form);
  if (!parsed.data) return { error: parsed.error };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("habits").insert(parsed.data);
  if (error) return { error: FAILED };
  refresh();
  return { message: "Habit added." };
}

export async function updateHabit(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseHabit(form);
  if (!parsed.data) return { error: parsed.error };
  if (!(await updateOwned("habits", formId(form), parsed.data))) return { error: FAILED };
  refresh();
  return { message: "Saved." };
}

/** Check-ins are limited to today and the six days before it. */
export async function checkIn(form: FormData) {
  const habit_id = formId(form, "habit_id");
  const day = parseDate(String(form.get("day")));
  const today = await userToday();
  if (!day || day > today || day < addDays(today, -6)) throw new Error("That day can't be changed.");
  const { supabase } = await requireUser();
  const { error } = form.get("change") === "undo"
    ? await supabase.from("habit_checkins").delete().eq("habit_id", habit_id).eq("day", day)
    : await supabase.from("habit_checkins").upsert({ habit_id, day }, { onConflict: "habit_id,day", ignoreDuplicates: true });
  if (error) throw new Error(FAILED);
  refresh();
}
