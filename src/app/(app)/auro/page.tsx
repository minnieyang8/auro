import Link from "next/link";
import { AgendaCard } from "@/components/AgendaCard";
import { GoalsCard, HabitsCard } from "@/components/DashboardCards";
import { EnvironmentHome } from "@/components/EnvironmentHome";
import { excluding, inactiveSeries } from "@/lib/calendar-query";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Home" };

export default async function Auro() {
  const { supabase, user } = await requireUser();
  const [profile, tasks] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).single(),
    supabase.from("tasks").select("id, title, due_date", { count: "exact" })
      .or(excluding(await inactiveSeries())).is("completed_at", null).is("hidden_at", null).is("archived_at", null)
      .order("due_date", { nullsFirst: false }).limit(5),
  ]);
  if (tasks.error) throw new Error("Could not load your tasks.");
  const name = profile.data?.display_name;
  return (
    <EnvironmentHome env="auro" greeting={name ? `Hello, ${name}` : "Hello"}>
      <AgendaCard />
      <section className="glass flex flex-col gap-2 p-5">
        <h2 className="flex justify-between font-semibold"><span>Open tasks</span><span>{tasks.count}</span></h2>
        {tasks.data.length === 0 && <p className="text-sm">Nothing open.</p>}
        {tasks.data.map((t) => (
          <Link key={t.id} href={`/auro/tasks/${t.id}`} className="solid flex justify-between gap-3 p-3 text-sm">
            <span className="min-w-0 break-words">{t.title}</span><span className="shrink-0">{t.due_date}</span>
          </Link>
        ))}
        <Link href="/auro/tasks" className="btn flex items-center justify-center">Manage tasks</Link>
      </section>
      <HabitsCard />
      <GoalsCard />
    </EnvironmentHome>
  );
}
