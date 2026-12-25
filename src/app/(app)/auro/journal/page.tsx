import Link from "next/link";
import { EntryForm } from "@/components/EntryForm";
import { ItemActions } from "@/components/ItemActions";
import { ViewTabs } from "@/components/ViewTabs";
import { ENTRY_KINDS, monthRange, MOODS, type Entry } from "@/lib/journal";
import { applyView, toView } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { likePattern, PAGE_SIZE } from "@/lib/tasks";
import { userToday } from "@/lib/today";
import { createEntry } from "./actions";

export const metadata = { title: "Journal" };

type Search = { view?: string; q?: string; month?: string; kind?: string; page?: string };

export default async function Journal({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const view = toView(params.view);
  const month = monthRange(params.month ?? "");
  const kind = Object.keys(ENTRY_KINDS).find((k) => k === params.kind);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const { supabase } = await requireUser();
  let query = applyView(supabase.from("journal_entries").select("*", { count: "exact" }), view);
  if (month) query = query.gte("entry_date", month.from).lte("entry_date", month.to);
  if (kind) query = query.eq("kind", kind);
  if (params.q) query = query.ilike("search", likePattern(params.q.slice(0, 100)));
  const { data, count, error } = await query.order("entry_date", { ascending: false }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load your journal.");
  const href = (change: Search) => `/auro/journal?${new URLSearchParams({ ...params, page: "1", ...change } as Record<string, string>)}`;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Journal</h1>
      <p className="text-sm">Private to your account. Entries are never shared or shown on your dashboard.</p>
      <details className="solid p-5">
        <summary className="cursor-pointer font-semibold">New entry</summary>
        <div className="mt-4"><EntryForm action={createEntry} today={await userToday()} submit="Save entry" /></div>
      </details>
      <ViewTabs view={view} href={(v) => href({ view: v })} />
      <form className="solid grid gap-2 p-3 sm:grid-cols-4" action="/auro/journal" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search entries" aria-label="Search entries" defaultValue={params.q} />
        <input className="field" type="month" name="month" aria-label="Month" defaultValue={params.month} />
        <select className="field" name="kind" aria-label="Type" defaultValue={kind ?? ""}><option value="">All types</option>{Object.entries(ENTRY_KINDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="btn sm:col-span-4">Apply</button>
      </form>
      {data.length === 0 && <p className="solid p-5 text-sm">No entries match.</p>}
      {(data as Entry[]).map((e) => (
        <article key={e.id} className="solid flex flex-col gap-2 p-4">
          <Link href={`/auro/journal/${e.id}`} className="min-w-0 break-words">
            <span className="font-semibold">{e.title}</span>
            <span className="block text-xs">{[e.entry_date, ENTRY_KINDS[e.kind], e.mood && `Mood: ${MOODS[e.mood - 1]}`].filter(Boolean).join(" · ")}</span>
          </Link>
          <ItemActions kind="journal" item={e} />
        </article>
      ))}
      <div className="flex justify-between">
        {page > 1 ? <Link className="chip" href={href({ page: String(page - 1) })}>Previous</Link> : <span />}
        {(count ?? 0) > page * PAGE_SIZE && <Link className="chip" href={href({ page: String(page + 1) })}>Next</Link>}
      </div>
    </div>
  );
}
