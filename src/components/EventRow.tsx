import Link from "next/link";
import { checkIn } from "@/app/(app)/auro/habits/actions";
import { completeOccurrence } from "@/app/(app)/auro/repeating/actions";
import { completeTask } from "@/app/(app)/auro/tasks/actions";
import type { Event } from "@/lib/calendar";
import { addDays } from "@/lib/dates";

const KIND = { task: "Task due", repeat: "Repeating task", start: "Task starts", goal: "Goal target", milestone: "Milestone", habit: "Habit" };

export function EventRow({ event: e, today }: { event: Event; today: string }) {
  const tick = (
    <button className="check" aria-label={`${e.done ? "Undo" : "Complete"} ${e.title} on ${e.day}`}>{e.done ? "✓" : ""}</button>
  );
  const canCheckIn = e.habit_id && e.day <= today && e.day >= addDays(today, -6);
  return (
    <div className="flex items-center gap-3">
      {canCheckIn ? (
        <form action={checkIn}><input type="hidden" name="habit_id" value={e.habit_id} /><input type="hidden" name="day" value={e.day} /><input type="hidden" name="change" value={e.done ? "undo" : "do"} />{tick}</form>
      ) : e.task_id && e.kind !== "start" ? (
        <form action={completeTask}><input type="hidden" name="id" value={e.task_id} /><input type="hidden" name="change" value={e.done ? "reopen" : "complete"} />{tick}</form>
      ) : e.series_id ? (
        <form action={completeOccurrence}><input type="hidden" name="series_id" value={e.series_id} /><input type="hidden" name="day" value={e.day} />{tick}</form>
      ) : (
        <span aria-hidden className="grid size-11 flex-none place-items-center text-lg">{e.done ? "✓" : "•"}</span>
      )}
      <Link href={e.href} className="min-w-0 flex-1 break-words">
        <span className={`font-semibold ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>
        <span className="block text-xs">{KIND[e.kind]}</span>
      </Link>
    </div>
  );
}
