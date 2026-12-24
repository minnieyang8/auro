import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemActions } from "@/components/ItemActions";
import { SeriesForm } from "@/components/SeriesForm";
import { goalChoices } from "@/lib/goal-choices";
import { isUuid } from "@/lib/organise";
import type { Series } from "@/lib/series";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { updateSeries } from "../actions";

export const metadata = { title: "Repeating task" };

export default async function SeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("task_series").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this series.");
  if (!data) notFound();
  const s = data as Series;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/repeating" className="text-sm font-medium underline">All repeating tasks</Link>
      <p className="solid p-4 text-sm">You are editing the <strong>whole series</strong>. Occurrences you completed or edited one by one keep their own details. Changing the schedule recalculates the other dates, past ones included.</p>
      <section className="solid p-5"><SeriesForm key={s.id} action={updateSeries} series={s} goals={await goalChoices(s.goal_id)} today={await userToday()} submit="Save whole series" /></section>
      <ItemActions kind="series" item={s} />
    </div>
  );
}
