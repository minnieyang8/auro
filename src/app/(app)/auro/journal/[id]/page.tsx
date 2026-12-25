import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { ItemActions } from "@/components/ItemActions";
import type { Entry } from "@/lib/journal";
import { isUuid } from "@/lib/organise";
import { requireUser } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { updateEntry } from "../actions";

export const metadata = { title: "Journal entry" };

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("journal_entries").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this entry.");
  if (!data) notFound();
  const e = data as Entry;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/auro/journal" className="text-sm font-medium underline">All entries</Link>
      <section className="solid p-5"><EntryForm key={e.id} action={updateEntry} entry={e} today={await userToday()} submit="Save changes" /></section>
      <ItemActions kind="journal" item={e} />
    </div>
  );
}
