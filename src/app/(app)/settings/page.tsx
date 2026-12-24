import { requireUser } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { linkGoogle, logout, saveHomeEnvironment } from "@/app/(auth)/actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, user } = await requireUser();
  const { data: settings } = await supabase.from("user_settings").select("home_environment").eq("user_id", user.id).maybeSingle();
  const linked = user.identities?.some((i) => i.provider === "google");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Settings</h1>
      <section className="solid p-5">
        <form action={saveHomeEnvironment} className="flex flex-col items-start gap-3">
          <label className="text-sm font-medium">Open after sign-in
            <select key={settings?.home_environment} className="field" name="home_environment" defaultValue={settings?.home_environment ?? "auro"}>
              <option value="auro">AURO</option><option value="dmitri">DMITRI</option><option value="goo">GOO</option>
            </select>
          </label>
          <button className="btn">Save</button>
        </form>
      </section>
      <section className="solid flex flex-col items-start gap-3 p-5">
        <h2 className="font-semibold">Account</h2>
        <p className="text-sm">Signed in as {user.email}</p>
        {env.googleAuth && !linked && <form action={linkGoogle}><button className="btn">Link Google account</button></form>}
        {linked && <p className="text-sm">Google account linked.</p>}
        <a className="text-sm font-medium underline" href="/reset-password">Change password</a>
        <form action={logout}><button className="btn">Sign out</button></form>
      </section>
    </div>
  );
}
