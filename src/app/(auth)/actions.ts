"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { cleanEmail, MIN_PASSWORD } from "@/lib/validation";

export type FormState = { error?: string; message?: string };

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  const settings = await supabase.from("user_settings").select("home_environment").eq("user_id", data.user.id).maybeSingle();
  redirect(`/${settings.data?.home_environment ?? "auro"}`);
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  if (!email) return { error: "Enter a valid email address." };
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${env.siteUrl()}/auth/callback` } });
  if (error) return { error: error.message };
  if (data.session) redirect("/auro");
  return { message: "Check your email to confirm your account." };
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = cleanEmail(form.get("email"));
  if (!email) return { error: "Enter a valid email address." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl()}/auth/callback?next=/reset-password` });
  if (error) return { error: error.message };
  return { message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { message: "Password updated." };
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${env.siteUrl()}/auth/callback` } });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function linkGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo: `${env.siteUrl()}/auth/callback?next=/settings` } });
  if (error || !data.url) redirect("/settings?error=link");
  redirect(data.url);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function saveHomeEnvironment(form: FormData) {
  const value = String(form.get("home_environment"));
  if (!["auro", "dmitri", "goo"].includes(value)) throw new Error("Unknown environment.");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("user_settings").update({ home_environment: value }).eq("user_id", user.id);
  if (error) throw new Error("Could not save your preference.");
  revalidatePath("/settings");
}
