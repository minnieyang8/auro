"use client";
import { useRef } from "react";
import { bulkOrganise } from "@/lib/archive-actions";

export function BulkList({ view, items }: { view: "hidden" | "archived"; items: { value: string; title: string; detail: string; href: string }[] }) {
  const ref = useRef<HTMLFormElement>(null);
  const boxes = () => [...(ref.current?.querySelectorAll<HTMLInputElement>("input[name=item]") ?? [])];
  const changes = view === "hidden" ? [["unhide", "Unhide"], ["archive", "Archive"]] : [["restore", "Restore"]];
  return (
    <form ref={ref} action={bulkOrganise} className="flex flex-col gap-2"
      onSubmit={(e) => {
        const chosen = boxes().filter((b) => b.checked).length;
        const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (!chosen) { e.preventDefault(); window.alert("Select at least one item first."); }
        else if (button?.value === "delete" && !window.confirm(`Permanently delete ${chosen} selected item(s)? Deleting a goal removes its milestones, a habit its history. Repeating tasks keep completed history unless you ticked the box. This cannot be undone.`)) e.preventDefault();
      }}>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="chip" onClick={() => { const all = boxes(), on = all.some((b) => !b.checked); all.forEach((b) => (b.checked = on)); }}>Select all</button>
        {changes.map(([change, label]) => <button key={change} className="chip" name="change" value={change}>{label}</button>)}
        <button className="chip text-red-800" name="change" value="delete">Delete permanently</button>
      </div>
      {items.some((i) => i.value.startsWith("series:")) && (
        <label className="chip gap-2 self-start"><input type="checkbox" name="history" />Also delete completed history of repeating tasks</label>
      )}
      {items.map((i) => (
        <div key={i.value} className="solid flex items-center gap-3 p-4">
          <input type="checkbox" name="item" value={i.value} aria-label={`Select ${i.title}`} className="size-5 flex-none" />
          <a href={i.href} className="min-w-0 flex-1 break-words"><span className="font-semibold">{i.title}</span><span className="block text-xs">{i.detail}</span></a>
        </div>
      ))}
    </form>
  );
}
