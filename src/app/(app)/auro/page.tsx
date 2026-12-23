import { EnvironmentHome } from "@/components/EnvironmentHome";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Home" };

export default async function Auro() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).single();
  return <EnvironmentHome env="auro" greeting={data?.display_name ? `Hello, ${data.display_name}` : "Hello"} />;
}
