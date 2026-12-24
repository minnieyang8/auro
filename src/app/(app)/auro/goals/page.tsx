import Link from "next/link";
import { GoalForm } from "@/components/GoalForm";
import { GoalSummary } from "@/components/GoalSummary";
import { ItemActions } from "@/components/ItemActions";
import { ViewTabs } from "@/components/ViewTabs";
import { HORIZONS, type Goal } from "@/lib/goals";
import { applyView, toView } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { likePattern, PAGE_SIZE } from "@/lib/tasks";
import { createGoal } from "./actions";

export const metadata = { title: "Goals" };

type Search = { view?: string; q?: string; status?: string; horizon?: string; page?: string };

export default async function Goals({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const view = toView(params.view);
  const status = params.status === "done" || params.status === "all" ? params.status : view === "active" ? "open" : "all";
  const horizon = Object.keys(HORIZONS).find((h) => h === params.horizon);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const { supabase } = await requireUser();
  let query = applyView(supabase.from("goals").select("*, goal_milestones(id, title, done)", { count: "exact" }), view);
  if (status === "open") query = query.is("completed_at", null);
  if (status === "done") query = query.not("completed_at", "is", null);
  if (horizon) query = query.eq("horizon", horizon);
  if (params.q) query = query.ilike("title", likePattern(params.q.slice(0, 100)));
  const { data, count, error } = await query.order("target_date", { nullsFirst: false }).order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load goals.");
  const goals = data as Goal[];
  const href = (change: Search) => `/auro/goals?${new URLSearchParams({ ...params, page: "1", ...change } as Record<string, string>)}`;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Goals</h1>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New goal</summary>
        <div className="mt-4"><GoalForm action={createGoal} submit="Add goal" /></div>
      </details>
      <ViewTabs view={view} href={(v) => href({ view: v, status: v === "active" ? "open" : "all" })} />
      <form className="solid grid gap-2 p-3 sm:grid-cols-4" action="/auro/goals" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search goals" aria-label="Search goals" defaultValue={params.q} />
        <select className="field" name="status" aria-label="Status" defaultValue={status}><option value="open">In progress</option><option value="done">Achieved</option><option value="all">All</option></select>
        <select className="field" name="horizon" aria-label="Type" defaultValue={horizon ?? ""}><option value="">Any type</option>{Object.entries(HORIZONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="btn sm:col-span-4">Apply</button>
      </form>
      {goals.length === 0 && <p className="solid p-5 text-sm">No goals match.</p>}
      {goals.map((g) => (
        <article key={g.id} className="solid flex flex-col gap-3 p-4">
          <GoalSummary goal={g} />
          <ItemActions kind="goal" item={g} />
        </article>
      ))}
      <div className="flex justify-between">
        {page > 1 ? <Link className="chip" href={href({ page: String(page - 1) })}>Previous</Link> : <span />}
        {(count ?? 0) > page * PAGE_SIZE && <Link className="chip" href={href({ page: String(page + 1) })}>Next</Link>}
      </div>
    </div>
  );
}
