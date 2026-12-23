import { requireUser } from "@/lib/supabase/server";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Profile" };

export default async function Profile() {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("username, display_name, bio").eq("id", user.id).single();
  if (error) throw new Error("Could not load your profile.");
  return (
    <div className="flex flex-col gap-4">
      <header><h1 className="text-3xl font-bold">Profile</h1><p>Only you can see this for now.</p></header>
      <ProfileForm profile={data} />
    </div>
  );
}
