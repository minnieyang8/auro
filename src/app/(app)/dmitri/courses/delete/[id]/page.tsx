import Link from "next/link";
import { notFound } from "next/navigation";
import { UNIT_KINDS, unitPaths, withDescendants } from "@/lib/notes";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { loadUnits } from "@/lib/units";
import { deleteUnit } from "../../actions";

export const metadata = { title: "Delete from courses" };

type Linked = { id: string; hidden_at: string | null; archived_at: string | null };

async function linkedNotes(unitIds: string[]) {
  const { supabase } = await requireUser();
  const all: Linked[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("study_notes").select("id, hidden_at, archived_at").in("unit_id", unitIds).order("id").range(from, from + 999);
    if (error) throw new Error("Could not check the linked notes.");
    all.push(...data);
    if (data.length < 1000) return all;
  }
}

export default async function DeleteUnit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ changed?: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const units = await loadUnits();
  const paths = unitPaths(units);
  const target = paths.find((u) => u.id === id);
  if (!target) notFound();
  const ids = withDescendants(units, id);
  const children = paths.filter((u) => u.id !== id && ids.includes(u.id));
  const notes = await linkedNotes(ids);
  const archived = notes.filter((n) => n.archived_at).length;
  const hidden = notes.filter((n) => !n.archived_at && n.hidden_at).length;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="break-words text-3xl font-bold">Delete {target.unit.name}?</h1>
      {(await searchParams).changed && <p role="alert" className="solid p-4 text-sm font-semibold">The contents changed since you last looked, so nothing was deleted. Check the list again.</p>}
      <section className="solid flex flex-col gap-3 p-5 text-sm">
        <p className="break-words">{UNIT_KINDS[target.unit.kind]}: {target.path}</p>
        <h2 className="font-semibold">{children.length ? `Also deletes ${children.length} unit(s) under it` : "Nothing is under it"}</h2>
        {children.length > 0 && (
          <ul aria-label="Units that will be deleted" className="list-disc pl-5">
            {children.map((c) => <li key={c.id} className="break-words">{UNIT_KINDS[c.unit.kind]}: {c.path}</li>)}
          </ul>
        )}
        <h2 className="font-semibold">{notes.length} linked note(s) will become unlinked</h2>
        {notes.length > 0 && <p>{notes.length - hidden - archived} active, {hidden} hidden, {archived} archived. None are deleted; find them under Notes with the “Not linked” filter.</p>}
      </section>
      <form key={[...ids, ...notes.map((n) => n.id)].join()} action={deleteUnit} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={id} />
        {ids.map((u) => <input key={u} type="hidden" name="unit" value={u} />)}
        {notes.map((n) => <input key={n.id} type="hidden" name="note" value={n.id} />)}
        <label className="solid flex items-center gap-3 p-4 text-sm">
          <input type="checkbox" name="confirm" required className="size-5 flex-none" />
          I understand that {ids.length} unit(s) will be permanently deleted.
        </label>
        <button className="btn">Delete permanently</button>
        <Link href="/dmitri/courses" className="chip self-start">Cancel</Link>
      </form>
    </div>
  );
}
