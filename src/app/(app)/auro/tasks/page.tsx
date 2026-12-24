import Link from "next/link";
import { ItemActions } from "@/components/ItemActions";
import { ViewTabs } from "@/components/ViewTabs";
import { excluding, inactiveSeries } from "@/lib/calendar-query";
import { applyView, toView } from "@/lib/organise";
import { TaskForm } from "@/components/TaskForm";
import { requireUser } from "@/lib/supabase/server";
import { likePattern, PAGE_SIZE, PRIORITIES, type Task } from "@/lib/tasks";
import { completeTask, createTask } from "./actions";

export const metadata = { title: "Tasks" };

type Search = { view?: string; q?: string; status?: string; priority?: string; sort?: string; page?: string };

export default async function Tasks({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const view = toView(params.view);
  const status = params.status === "done" || params.status === "all" ? params.status : "open";
  const priority = PRIORITIES.find((p) => p === params.priority);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const { supabase } = await requireUser();
  const { data: goals } = await applyView(supabase.from("goals").select("id, title"), "active").order("title");
  let query = applyView(supabase.from("tasks").select("*", { count: "exact" }), view);
  if (view === "active") query = query.or(excluding(await inactiveSeries()));
  if (status === "open") query = query.is("completed_at", null);
  if (status === "done") query = query.not("completed_at", "is", null);
  if (priority) query = query.eq("priority", priority);
  if (params.q) query = query.ilike("title", likePattern(params.q.slice(0, 100)));
  query = params.sort === "new" ? query.order("created_at", { ascending: false })
    : params.sort === "priority" ? query.order("priority", { ascending: false })
    : query.order("due_date", { nullsFirst: false });
  const { data, count, error } = await query.order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load tasks.");
  const tasks = data as Task[];

  const href = (change: Search) => `/auro/tasks?${new URLSearchParams({ ...params, page: "1", ...change } as Record<string, string>)}`;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Tasks</h1>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New task</summary>
        <div className="mt-4"><TaskForm action={createTask} goals={goals ?? []} submit="Add task" /></div>
      </details>
      <Link href="/auro/repeating" className="chip self-start">Repeating tasks</Link>
      <ViewTabs view={view} href={(v) => href({ view: v, status: v === "active" ? "open" : "all" })} />
      <form className="solid grid gap-2 p-3 sm:grid-cols-5" action="/auro/tasks" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search titles" aria-label="Search titles" defaultValue={params.q} />
        <select className="field" name="status" aria-label="Status" defaultValue={status}><option value="open">Open</option><option value="done">Done</option><option value="all">All</option></select>
        <select className="field capitalize" name="priority" aria-label="Priority" defaultValue={priority ?? ""}><option value="">Any priority</option>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select>
        <select className="field" name="sort" aria-label="Sort by" defaultValue={params.sort ?? "due"}><option value="due">Due date</option><option value="priority">Priority</option><option value="new">Newest</option></select>
        <button className="btn sm:col-span-5">Apply</button>
      </form>
      {tasks.length === 0 ? (
        <p className="solid p-5 text-sm">{view === "active" ? "No tasks match. Add one above, or change the filters." : `Nothing ${view} matches.`}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((t) => (
            <li key={t.id} className="solid flex flex-col gap-2 p-4">
              <div className="flex items-start gap-3">
                <form action={completeTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="check" name="change" value={t.completed_at ? "reopen" : "complete"} aria-label={`${t.completed_at ? "Reopen" : "Complete"} ${t.title}`}>{t.completed_at ? "✓" : ""}</button>
                </form>
                <Link href={`/auro/tasks/${t.id}`} className="min-w-0 flex-1 break-words">
                  <span className={`font-semibold ${t.completed_at ? "line-through opacity-60" : ""}`}>{t.title}</span>
                  <span className="block text-xs">{[`${t.priority[0].toUpperCase()}${t.priority.slice(1)} priority`, t.due_date && `Due ${t.due_date}`, t.series_id && "Repeats", t.category, ...t.tags.map((x) => `#${x}`)].filter(Boolean).join(" · ")}</span>
                </Link>
              </div>
              <ItemActions kind="task" item={t} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-between">
        {page > 1 ? <Link className="chip" href={href({ page: String(page - 1) })}>Previous</Link> : <span />}
        {(count ?? 0) > page * PAGE_SIZE && <Link className="chip" href={href({ page: String(page + 1) })}>Next</Link>}
      </div>
    </div>
  );
}
