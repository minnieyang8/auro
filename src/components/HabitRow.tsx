import Link from "next/link";
import { checkIn } from "@/app/(app)/auro/habits/actions";
import { streaks, type Habit } from "@/lib/habits";

export function HabitRow({ habit, today }: { habit: Habit; today: string }) {
  const days = habit.habit_checkins.map((c) => c.day);
  const done = days.includes(today);
  const s = streaks(habit, days, today);
  return (
    <div className="flex items-center gap-3">
      <form action={checkIn}>
        <input type="hidden" name="habit_id" value={habit.id} /><input type="hidden" name="day" value={today} />
        <button className="check" name="change" value={done ? "undo" : "do"} disabled={!!habit.archived_at} aria-label={`${done ? "Undo" : "Check in"} ${habit.title}`}>{done ? "✓" : ""}</button>
      </form>
      <Link href={`/auro/habits/${habit.id}`} className="min-w-0 flex-1 break-words">
        <span className="font-semibold">{habit.title}</span>
        <span className="block text-xs">{`Streak ${s.current} ${s.unit}${s.current === 1 ? "" : "s"}`}{habit.time_of_day !== "anytime" && ` · ${habit.time_of_day === "morning" ? "Morning" : "Evening"} routine`}</span>
      </Link>
    </div>
  );
}
