"use client";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { useSaveForm } from "@/components/useSaveForm";
import { SOURCES, type Note } from "@/lib/notes";

export function NoteForm({ action, note, units, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>; note?: Note; units: { id: string; path: string }[]; submit: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !note });
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2">
      {note && <input type="hidden" name="id" value={note.id} />}
      <label className="text-sm font-medium sm:col-span-2">Title<input className="field" name="title" required maxLength={200} defaultValue={note?.title} /></label>
      <label className="text-sm font-medium">Source
        <select className="field" name="source" defaultValue={note?.source ?? "personal"}>{Object.entries(SOURCES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Belongs to
        <select className="field" name="unit_id" defaultValue={note?.unit_id ?? ""}><option value="">Not linked</option>{units.map((u) => <option key={u.id} value={u.id}>{u.path}</option>)}</select>
      </label>
      <label className="text-sm font-medium sm:col-span-2">Note<textarea className="field" name="body" rows={10} maxLength={50000} defaultValue={note?.body} /></label>
      <FormMessage state={state} />
      <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
