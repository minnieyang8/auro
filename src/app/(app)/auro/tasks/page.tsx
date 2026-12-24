import Link from "next/link";
import { TaskActions } from "@/components/TaskActions";
import { TaskForm } from "@/components/TaskForm";
import { requireUser } from "@/lib/supabase/server";
import { likePattern, PAGE_SIZE, PRIORITIES, VIEWS, type Task, type View } from "@/lib/tasks";
import { changeTask, createTask } from "./actions";

export const metadata = { title: "Tasks" };

type Search = { view?: string; q?: string; status?: string; priority?: string; sort?: string; page?: string };

export default async function Tasks({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const view: View = VIEWS.find((v) => v === params.view) ?? "active";
  const status = params.status === "done" || params.status === "all" ? params.status : "open";
  const priority = PRIORITIES.find((p) => p === params.priority);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const { supabase } = await requireUser();
  let query = supabase.from("tasks").select("*", { count: "exact" });
  query = view === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (view === "active") query = query.is("hidden_at", null);
  if (view === "hidden") query = query.not("hidden_at", "is", null);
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
        <div className="mt-4"><TaskForm action={createTask} submit="Add task" /></div>
      </details>
      <nav aria-label="Task views" className="flex gap-2">
        {VIEWS.map((v) => <Link key={v} href={href({ view: v, status: v === "active" ? "open" : "all" })} className="chip capitalize" aria-current={v === view ? "page" : undefined}>{v}</Link>)}
      </nav>
      <form className="solid grid gap-2 p-3 sm:grid-cols-5" action="/auro/tasks">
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
                <form action={changeTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="check" name="change" value={t.completed_at ? "reopen" : "complete"} aria-label={`${t.completed_at ? "Reopen" : "Complete"} ${t.title}`}>{t.completed_at ? "✓" : ""}</button>
                </form>
                <Link href={`/auro/tasks/${t.id}`} className="min-w-0 flex-1 break-words">
                  <span className={`font-semibold ${t.completed_at ? "line-through opacity-60" : ""}`}>{t.title}</span>
                  <span className="block text-xs">{[`${t.priority[0].toUpperCase()}${t.priority.slice(1)} priority`, t.due_date && `Due ${t.due_date}`, t.category, ...t.tags.map((x) => `#${x}`)].filter(Boolean).join(" · ")}</span>
                </Link>
              </div>
              <TaskActions task={t} />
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
