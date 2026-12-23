import { requireUser } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { linkGoogle, logout } from "@/app/(auth)/actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireUser();
  const linked = user.identities?.some((i) => i.provider === "google");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Settings</h1>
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
