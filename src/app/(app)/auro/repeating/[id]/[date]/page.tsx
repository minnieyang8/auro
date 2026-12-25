import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ConfirmButton } from "@/components/ConfirmButton";
import { TaskForm } from "@/components/TaskForm";
import { parseDate } from "@/lib/dates";
import { goalChoices } from "@/lib/goal-choices";
import { isUuid } from "@/lib/organise";
import { occursOn } from "@/lib/recurrence";
import type { Series } from "@/lib/series";
import { requireUser } from "@/lib/supabase/server";
import { completeOccurrence, saveOccurrence, skipOccurrence } from "../../actions";

export const metadata = { title: "One occurrence" };

export default async function OccurrencePage({ params }: { params: Promise<{ id: string; date: string }> }) {
  const { id, date } = await params;
  if (!isUuid(id) || !parseDate(date)) notFound();
  const { supabase } = await requireUser();
  const [series, row, skip] = await Promise.all([
    supabase.from("task_series").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("id").eq("series_id", id).eq("occurrence_date", date).maybeSingle(),
    supabase.from("series_skips").select("day").eq("series_id", id).eq("day", date).maybeSingle(),
  ]);
  if (series.error || row.error || skip.error) throw new Error("Could not load this date.");
  if (!series.data) notFound();
  if (row.data) redirect(`/auro/tasks/${row.data.id}`);
  const s = series.data as Series;
  if (skip.data || !occursOn(s, date)) notFound();
  const fields = <><input type="hidden" name="series_id" value={s.id} /><input type="hidden" name="day" value={date} /></>;
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/auro/calendar?view=day&date=${date}`} className="text-sm font-medium underline">Back to {date}</Link>
      <div className="solid flex flex-wrap items-center gap-2 p-4 text-sm">
        <p className="min-w-0 flex-1">This is <strong>one occurrence</strong>, on {date}.</p>
        <Link href={`/auro/repeating/${s.id}?from=${date}`} className="chip">Edit this and future</Link>
        <Link href={`/auro/repeating/${s.id}`} className="chip">Edit whole series</Link>
        <form action={completeOccurrence}>{fields}<button className="btn">Mark done</button></form>
        <form action={skipOccurrence}>{fields}<ConfirmButton className="chip text-red-800" message="Delete only this date? The rest of the series stays. This cannot be undone.">Delete this one</ConfirmButton></form>
      </div>
      <section className="solid p-5">
        <TaskForm action={saveOccurrence} goals={await goalChoices(s.goal_id)} submit="Save only this one" keep hidden={{ series_id: s.id, day: date }}
          task={{ ...s, id: undefined, start_date: null, due_date: date, completed_at: null }} />
      </section>
    </div>
  );
}
