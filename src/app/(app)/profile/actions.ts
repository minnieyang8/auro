"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { parseProfile } from "@/lib/validation";
import type { FormState } from "@/app/(auth)/actions";

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseProfile(form);
  if ("error" in parsed) return { error: parsed.error };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { error: error.code === "23505" ? "That username is taken." : "Could not save. Try again." };
  revalidatePath("/", "layout");
  return { message: "Saved." };
}
