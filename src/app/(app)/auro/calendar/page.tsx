import Link from "next/link";
import { EventRow } from "@/components/EventRow";
import { daysBetween, MODES, range, shift, type Mode } from "@/lib/calendar";
import { loadEvents } from "@/lib/calendar-query";
import { parseDate, weekday } from "@/lib/dates";
import { DAY_NAMES } from "@/lib/habits";
import { userToday } from "@/lib/today";

export const metadata = { title: "Calendar" };

const label = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(`${day}T00:00:00Z`));

export default async function Calendar({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const params = await searchParams;
  const mode: Mode = MODES.find((m) => m === params.view) ?? "month";
  const today = await userToday();
  const asked = parseDate(params.date ?? "");
  const date = asked && asked >= "1970-01-01" && asked <= "2199-12-31" ? asked : today;
  const { from, to } = range(mode, date);
  const events = await loadEvents(from, to);
  const href = (view: Mode, d: string) => `/auro/calendar?view=${view}&date=${d}`;
  const title = mode === "month" ? label(date, { month: "long", year: "numeric" })
    : mode === "day" ? label(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : `${label(from, { day: "numeric", month: "short" })} – ${label(to, { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      <nav aria-label="Calendar" className="flex flex-wrap gap-2">
        {MODES.map((m) => <Link key={m} href={href(m, date)} className="chip capitalize" aria-current={m === mode ? "page" : undefined}>{m}</Link>)}
        <span className="flex-1" />
        <span className="flex gap-2">
          <Link href={href(mode, shift(mode, date, -1))} className="chip" aria-label="Previous">‹</Link>
          <Link href={href(mode, today)} className="chip">Today</Link>
          <Link href={href(mode, shift(mode, date, 1))} className="chip" aria-label="Next">›</Link>
        </span>
      </nav>
      <form action="/auro/calendar" className="flex gap-2" key={`${mode}${date}`}>
        <input type="hidden" name="view" value={mode} />
        <input className="field" type="date" name="date" aria-label="Go to date" defaultValue={date} />
        <button className="btn">Go</button>
      </form>

      {mode === "month" && (
        <div className="solid grid grid-cols-7 gap-px overflow-hidden p-2 text-center text-xs">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <div key={d} className="py-1 font-semibold">{DAY_NAMES[d]}</div>)}
          {daysBetween(from, to).map((day) => {
            const items = events.filter((e) => e.day === day);
            return (
              <Link key={day} href={href("day", day)} aria-label={`${day}, ${items.length} items`}
                className={`flex min-h-16 min-w-0 flex-col gap-0.5 rounded-lg p-1 ${day === today ? "outline-2 outline-(--accent)" : ""} ${day.slice(0, 7) === date.slice(0, 7) ? "" : "opacity-40"}`}>
                <span className="font-semibold">{Number(day.slice(8))}</span>
                {items.length > 0 && <span className="font-semibold text-(--accent) sm:hidden">{items.length}</span>}
                {items.slice(0, 3).map((e) => <span key={e.key} className={`hidden truncate text-left sm:block ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>)}
                {items.length > 3 && <span className="hidden text-left sm:block">+{items.length - 3} more</span>}
              </Link>
            );
          })}
        </div>
      )}

      {mode !== "month" && daysBetween(from, to).map((day) => {
        const items = events.filter((e) => e.day === day);
        return (
          <section key={day} className="solid flex flex-col gap-2 p-4" aria-label={day}>
            {mode === "week" && <h2 className="font-semibold"><Link href={href("day", day)}>{DAY_NAMES[weekday(day)]} {label(day, { day: "numeric", month: "short" })}{day === today ? " · Today" : ""}</Link></h2>}
            {items.length === 0 && <p className="text-sm">Nothing scheduled.</p>}
            {items.map((e) => <EventRow key={e.key} event={e} today={today} />)}
          </section>
        );
      })}
    </div>
  );
}
