"use client";
import { useState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/FormMessage";
import { useSaveForm } from "@/components/useSaveForm";
import { ENTRY_KINDS, MOODS, PROMPTS, type Entry } from "@/lib/journal";

export function EntryForm({ action, entry, today, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>; entry?: Entry; today: string; submit: string;
}) {
  const { state, pending, form } = useSaveForm(action, { resetOnSuccess: !entry });
  const [prompt, setPrompt] = useState(entry?.prompt ?? "");
  return (
    <form {...form} onReset={() => setPrompt("")} className="grid gap-3 sm:grid-cols-3">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <label className="text-sm font-medium">Date<input className="field" type="date" name="entry_date" required defaultValue={entry?.entry_date ?? today} /></label>
      <label className="text-sm font-medium">Type
        <select className="field" name="kind" defaultValue={entry?.kind ?? "daily"}>{Object.entries(ENTRY_KINDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Mood, optional
        <select className="field" name="mood" defaultValue={entry?.mood ?? ""}><option value="">Not noted</option>{MOODS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
      </label>
      <label className="text-sm font-medium sm:col-span-3">Prompt, optional
        <select className="field" name="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)}>
          <option value="">No prompt</option>
          {[...new Set([...PROMPTS, ...(entry?.prompt ? [entry.prompt] : [])])].map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium sm:col-span-3">Title, optional<input className="field" name="title" maxLength={200} defaultValue={entry?.title} /></label>
      <label className="text-sm font-medium sm:col-span-3">{prompt || "Entry"}<textarea className="field" name="body" rows={8} required maxLength={20000} defaultValue={entry?.body} /></label>
      <FormMessage state={state} />
      <button className="btn sm:col-span-3" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
