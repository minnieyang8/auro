import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemActions } from "@/components/ItemActions";
import { SeriesForm } from "@/components/SeriesForm";
import { goalChoices } from "@/lib/goal-choices";
import { isUuid } from "@/lib/organise";
import type { Series } from "@/lib/series";
import { requireUser } from "@/lib/supabase/server";
import { parseDate } from "@/lib/dates";
import { userToday } from "@/lib/today";
import { updateFuture, updateSeries } from "../actions";

export const metadata = { title: "Repeating task" };

export default async function SeriesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const { id } = await params;
  const asked = parseDate((await searchParams).from ?? "");
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("task_series").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this series.");
  if (!data) notFound();
  const s = data as Series;
  const from = asked ?? undefined;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/repeating" className="text-sm font-medium underline">All repeating tasks</Link>
      {from && (s.hidden_at || s.archived_at) ? (
        <p className="solid p-4 text-sm">Restore or unhide this series before changing its future dates.</p>
      ) : (
        <>
          <p className="solid p-4 text-sm">
            {from ? <>You are changing <strong>{from} and every date after it</strong>. Earlier dates and completed occurrences stay as they are.</>
              : <>You are editing the <strong>whole series</strong>. Occurrences you completed or edited one by one keep their own details. Changing the schedule recalculates the other dates, past ones included. To leave the past alone, open a date and choose “This and future”.</>}
          </p>
          <section className="solid p-5">
            <SeriesForm key={`${s.id}${from ?? ""}`} action={from ? updateFuture : updateSeries} series={s} from={from} goals={await goalChoices(s.goal_id)} today={await userToday()} submit={from ? "Save this and future" : "Save whole series"} />
          </section>
        </>
      )}
      <ItemActions kind="series" item={s} />
    </div>
  );
}
