import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemActions } from "@/components/ItemActions";
import { NoteForm } from "@/components/NoteForm";
import { unitPaths, type Note } from "@/lib/notes";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { loadUnits } from "@/lib/units";
import { updateNote } from "../actions";

export const metadata = { title: "Note" };

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("study_notes").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this note.");
  if (!data) notFound();
  const n = data as Note;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/dmitri/notes" className="text-sm font-medium underline">All notes</Link>
      <section className="solid p-5"><NoteForm key={n.id} action={updateNote} note={n} units={unitPaths(await loadUnits())} submit="Save changes" /></section>
      <ItemActions kind="note" item={n} />
    </div>
  );
}
