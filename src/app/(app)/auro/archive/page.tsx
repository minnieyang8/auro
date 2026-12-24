import Link from "next/link";
import { BulkList } from "@/components/BulkList";
import { applyView, KINDS, type Kind } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { likePattern } from "@/lib/tasks";

export const metadata = { title: "Archive" };

const LIMIT = 100;

export default async function Archive({ searchParams }: { searchParams: Promise<{ view?: string; kind?: string; q?: string }> }) {
  const params = await searchParams;
  const view = params.view === "archived" ? "archived" : "hidden";
  const kinds = Object.keys(KINDS) as Kind[];
  const only = kinds.find((k) => k === params.kind);
  const q = params.q?.slice(0, 100) ?? "";
  const { supabase } = await requireUser();

  let capped = false;
  const groups = await Promise.all((only ? [only] : kinds).map(async (kind) => {
    let query = applyView(supabase.from(KINDS[kind].table).select("id, title, hidden_at, archived_at"), view);
    if (q) query = query.ilike("title", likePattern(q));
    const { data, error } = await query.order("title").limit(LIMIT);
    if (error) throw new Error("Could not load your items.");
    capped ||= data.length === LIMIT;
    return data.map((x) => ({
      value: `${kind}:${x.id}`, title: x.title as string, href: `${KINDS[kind].path}/${x.id}`,
      detail: `${KINDS[kind].label} · ${view === "hidden" ? "Hidden" : "Archived"} ${String(view === "hidden" ? x.hidden_at : x.archived_at).slice(0, 10)}`,
    }));
  }));
  const items = groups.flat();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Archive Centre</h1>
      <nav aria-label="Views" className="flex gap-2">
        {(["hidden", "archived"] as const).map((v) => <Link key={v} href={`/auro/archive?view=${v}`} className="chip capitalize" aria-current={v === view ? "page" : undefined}>{v}</Link>)}
      </nav>
      <p className="text-sm">{view === "hidden" ? "Hidden items are out of sight for now." : "Archived items are kept as history."} Deleted items are gone for good and do not appear here.</p>
      <form action="/auro/archive" className="solid grid gap-2 p-3 sm:grid-cols-4" key={JSON.stringify(params)}>
        <input type="hidden" name="view" value={view} />
        <input className="field sm:col-span-2" type="search" name="q" placeholder="Search titles" aria-label="Search titles" defaultValue={q} />
        <select className="field" name="kind" aria-label="Type" defaultValue={only ?? ""}><option value="">All types</option>{kinds.map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}</select>
        <button className="btn">Apply</button>
      </form>
      {items.length === 0 ? <p className="solid p-5 text-sm">Nothing {view} matches.</p> : <BulkList key={JSON.stringify(params)} view={view} items={items} />}
      {capped && <p className="text-sm">Showing the first {LIMIT} of each type. Search to find others.</p>}
    </div>
  );
}
