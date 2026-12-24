import { Shell } from "@/components/Shell";
import { TimezoneSync } from "@/components/TimezoneSync";
import { requireUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("user_settings").select("timezone").eq("user_id", user.id).maybeSingle();
  return <Shell>{data && <TimezoneSync saved={data.timezone} />}{children}</Shell>;
}
