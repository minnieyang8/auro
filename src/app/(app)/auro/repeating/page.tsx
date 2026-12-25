import Link from "next/link";
import { ItemActions } from "@/components/ItemActions";
import { SeriesForm } from "@/components/SeriesForm";
import { ViewTabs } from "@/components/ViewTabs";
import { addDays } from "@/lib/dates";
import { goalChoices } from "@/lib/goal-choices";
import { applyView, toView } from "@/lib/organise";
import { describeRule, occurrences } from "@/lib/recurrence";
import type { Series } from "@/lib/series";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { createSeries } from "./actions";

export const metadata = { title: "Repeating tasks" };

export default async function Repeating({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const view = toView((await searchParams).view);
  const { supabase } = await requireUser();
  const today = await userToday();
  const [{ data, error }, goals] = await Promise.all([
    applyView(supabase.from("task_series").select("*"), view).order("created_at").limit(200),
    goalChoices(),
  ]);
  if (error) throw new Error("Could not load repeating tasks.");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Repeating tasks</h1>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New repeating task</summary>
        <div className="mt-4"><SeriesForm action={createSeries} goals={goals} today={today} submit="Add repeating task" /></div>
      </details>
      <ViewTabs view={view} href={(v) => `/auro/repeating?view=${v}`} />
      {data.length === 0 && <p className="solid p-5 text-sm">Nothing here.</p>}
      {(data as Series[]).map((s) => {
        const next = view === "active" ? occurrences(s, today, addDays(today, 400))[0] : undefined;
        return (
          <article key={s.id} className="solid flex flex-col gap-2 p-4">
            <Link href={`/auro/repeating/${s.id}`} className="min-w-0 break-words">
              <span className="font-semibold">{s.title}</span>
              <span className="block text-xs">{describeRule(s)}</span>
            </Link>
            {view === "active" && !next && <p className="text-sm">No more dates.</p>}
            {next && <Link href={`/auro/repeating/${s.id}/${next}`} className="text-sm underline">Next date: {next}</Link>}
            <ItemActions kind="series" item={s} />
          </article>
        );
      })}
    </div>
  );
}
