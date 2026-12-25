import { ConfirmButton } from "@/components/ConfirmButton";
import { KINDS, type Kind, type Organisable } from "@/lib/organise";
import { deleteItem, organiseItem } from "@/lib/organise-actions";

export function ItemActions({ kind, item }: { kind: Kind; item: Organisable }) {
  const changes = item.archived_at ? [["restore", "Restore"]]
    : [["archive", "Archive"], item.hidden_at ? ["unhide", "Unhide"] : ["hide", "Hide"]];
  return (
    <div className="flex flex-wrap gap-2">
      {changes.map(([change, label]) => (
        <form key={change} action={organiseItem}>
          <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={item.id} />
          <button className="chip" name="change" value={change}>{label}</button>
        </form>
      ))}
      <form action={deleteItem}>
        <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={item.id} />
        <ConfirmButton className="chip text-red-800" message={`${KINDS[kind].warning} This cannot be undone.`}>Delete</ConfirmButton>
      </form>
      {kind === "series" && (
        <form action={deleteItem}>
          <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={item.id} /><input type="hidden" name="history" value="1" />
          <ConfirmButton className="chip text-red-800" message="Delete this repeating task AND its completed history? This cannot be undone.">Delete with history</ConfirmButton>
        </form>
      )}
    </div>
  );
}
