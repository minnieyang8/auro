"use client";
import { useSaveForm } from "@/components/useSaveForm";
import { saveProfile } from "./actions";
import type { ProfileInput } from "@/lib/validation";

export function ProfileForm({ profile }: { profile: ProfileInput }) {
  const { state, pending, form } = useSaveForm(saveProfile);
  return (
    <form {...form} className="solid flex flex-col gap-4 p-5">
      <label className="text-sm font-medium">Username<input className="field" name="username" defaultValue={profile.username ?? ""} maxLength={24} /></label>
      <label className="text-sm font-medium">Display name<input className="field" name="display_name" defaultValue={profile.display_name} maxLength={60} /></label>
      <label className="text-sm font-medium">Bio<textarea className="field" name="bio" rows={4} defaultValue={profile.bio} maxLength={280} /></label>
      {state.error && <p role="alert" className="text-sm font-medium text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="text-sm font-medium">{state.message}</p>}
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
