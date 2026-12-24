import Link from "next/link";
import { EventRow } from "@/components/EventRow";
import { loadEvents } from "@/lib/calendar-query";
import { addDays } from "@/lib/dates";
import { userToday } from "@/lib/today";

export async function AgendaCard() {
  const today = await userToday();
  const events = await loadEvents(addDays(today, -7), addDays(today, 7));
  // Habits have their own card.
  const plan = events.filter((e) => e.kind !== "habit" && e.kind !== "start" && !e.done);
  const now = plan.filter((e) => e.day <= today), soon = plan.filter((e) => e.day > today);
  return (
    <section className="glass flex flex-col gap-2 p-5">
      <h2 className="font-semibold">Today and the past week</h2>
      {now.length === 0 && <p className="text-sm">Nothing due.</p>}
      {now.slice(0, 8).map((e) => <div key={e.key} className="solid p-3"><EventRow event={e} today={today} />{e.day < today && <p className="text-xs font-semibold text-red-800">Overdue since {e.day}</p>}</div>)}
      {now.length > 8 && <p className="text-sm">{now.length - 8} more in the calendar.</p>}
      <h2 className="mt-2 font-semibold">Next 7 days</h2>
      {soon.length === 0 && <p className="text-sm">Nothing coming up.</p>}
      {soon.slice(0, 5).map((e) => <Link key={e.key} href={e.href} className="solid flex justify-between gap-3 p-3 text-sm"><span className="min-w-0 break-words">{e.title}</span><span className="shrink-0">{e.day.slice(5)}</span></Link>)}
      <Link href="/auro/calendar" className="btn flex items-center justify-center">Open calendar</Link>
    </section>
  );
}
