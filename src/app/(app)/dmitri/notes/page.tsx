import Link from "next/link";
import { ItemActions } from "@/components/ItemActions";
import { NoteForm } from "@/components/NoteForm";
import { ViewTabs } from "@/components/ViewTabs";
import { SOURCES, unitPaths, withDescendants, type Note } from "@/lib/notes";
import { applyView, toView } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { likePattern, PAGE_SIZE } from "@/lib/tasks";
import { loadUnits } from "@/lib/units";
import { createNote } from "./actions";

export const metadata = { title: "Notes" };

type Search = { view?: string; q?: string; unit?: string; source?: string; page?: string };

export default async function Notes({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const view = toView(params.view);
  const units = await loadUnits();
  const paths = unitPaths(units);
  const unit = paths.find((u) => u.id === params.unit)?.id;
  const source = Object.keys(SOURCES).find((s) => s === params.source);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const { supabase } = await requireUser();
  let query = applyView(supabase.from("study_notes").select("*", { count: "exact" }), view);
  if (params.unit === "none") query = query.is("unit_id", null);
  else if (unit) query = query.in("unit_id", withDescendants(units, unit));
  if (source) query = query.eq("source", source);
  if (params.q) query = query.ilike("search", likePattern(params.q.slice(0, 100)));
  const { data, count, error } = await query.order("updated_at", { ascending: false }).order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load your notes.");
  const href = (change: Search) => `/dmitri/notes?${new URLSearchParams({ ...params, page: "1", ...change } as Record<string, string>)}`;
  const path = new Map(paths.map((u) => [u.id, u.path]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Academic notes</h1>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New note</summary>
        <div className="mt-4"><NoteForm action={createNote} units={paths} submit="Save note" /></div>
      </details>
      <ViewTabs view={view} href={(v) => href({ view: v })} />
      <form className="solid grid gap-2 p-3 sm:grid-cols-4" action="/dmitri/notes" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search notes" aria-label="Search notes" defaultValue={params.q} />
        <select className="field" name="unit" aria-label="Course or topic" defaultValue={params.unit === "none" ? "none" : unit ?? ""}><option value="">Everything</option><option value="none">Not linked</option>{paths.map((u) => <option key={u.id} value={u.id}>{u.path}</option>)}</select>
        <select className="field" name="source" aria-label="Source" defaultValue={source ?? ""}><option value="">All sources</option>{Object.entries(SOURCES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="btn sm:col-span-4">Apply</button>
      </form>
      {data.length === 0 && <p className="solid p-5 text-sm">No notes match.</p>}
      {(data as Note[]).map((n) => (
        <article key={n.id} className="solid flex flex-col gap-2 p-4">
          <Link href={`/dmitri/notes/${n.id}`} className="min-w-0 break-words">
            <span className="font-semibold">{n.title}</span>
            <span className="block text-xs">{[SOURCES[n.source], n.unit_id ? path.get(n.unit_id) : "Not linked"].filter(Boolean).join(" · ")}</span>
          </Link>
          <ItemActions kind="note" item={n} />
        </article>
      ))}
      <div className="flex justify-between">
        {page > 1 ? <Link className="chip" href={href({ page: String(page - 1) })}>Previous</Link> : <span />}
        {(count ?? 0) > page * PAGE_SIZE && <Link className="chip" href={href({ page: String(page + 1) })}>Next</Link>}
      </div>
    </div>
  );
}
