import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CHILD, UNIT_KINDS, unitPaths, type Unit } from "@/lib/notes";
import { loadUnits } from "@/lib/units";
import { addUnit, deleteUnit, moveUnit, renameUnit } from "./actions";

export const metadata = { title: "Courses" };

function Add({ kind, parent }: { kind: Unit["kind"]; parent?: Unit }) {
  const label = `New ${kind}${parent ? ` in ${parent.name}` : kind === "course" ? " without a semester" : ""}`;
  return (
    <form action={addUnit} className="flex gap-2">
      <input type="hidden" name="kind" value={kind} />
      {parent && <input type="hidden" name="parent_id" value={parent.id} />}
      <input className="field" name="name" required maxLength={200} aria-label={label} placeholder={label} />
      <button className="btn" aria-label={`Add: ${label}`}>Add</button>
    </form>
  );
}

export default async function Courses() {
  const tree = unitPaths(await loadUnits());
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Courses</h1>
      <p className="text-sm">Set up semesters, courses, modules and topics, then link notes to them.</p>
      <section className="solid flex flex-col gap-2 p-4"><Add kind="semester" /><Add kind="course" /></section>
      {tree.length === 0 && <p className="solid p-5 text-sm">Nothing yet. Start with a semester.</p>}
      {tree.map(({ unit, depth, path }) => {
        const child = CHILD[unit.kind];
        return (
          <section key={unit.id} aria-label={path} className="solid p-4" style={{ marginLeft: `${depth * 0.75}rem` }}>
            <h2 className="break-words font-semibold">{unit.name}</h2>
            <p className="text-xs">{UNIT_KINDS[unit.kind]}</p>
            <details className="mt-2">
              <summary className="chip">Manage</summary>
              <div className="mt-2 flex flex-col gap-2">
                <Link href={`/dmitri/notes?unit=${unit.id}`} className="chip self-start">View notes</Link>
                {child && <Add kind={child} parent={unit} />}
                <form action={renameUnit} className="flex gap-2">
                  <input type="hidden" name="id" value={unit.id} />
                  <input className="field" key={unit.name} name="name" required maxLength={200} defaultValue={unit.name} aria-label={`Name of ${unit.name}`} />
                  <button className="chip">Rename</button>
                </form>
                {unit.kind !== "semester" && (
                  <form action={moveUnit} className="flex gap-2">
                    <input type="hidden" name="id" value={unit.id} />
                    <select className="field" key={unit.parent_id ?? ""} name="parent_id" required={unit.kind !== "course"} defaultValue={unit.parent_id ?? ""} aria-label={`Move ${unit.name} to`}>
                      {unit.kind === "course" && <option value="">No semester</option>}
                      {tree.filter((t) => CHILD[t.unit.kind] === unit.kind).map((t) => <option key={t.id} value={t.id}>{t.path}</option>)}
                    </select>
                    <button className="chip">Move</button>
                  </form>
                )}
                <form action={deleteUnit}>
                  <input type="hidden" name="id" value={unit.id} />
                  <ConfirmButton className="chip text-red-800" message={`Permanently delete ${unit.name} and everything under it? Notes are kept but unlinked.`}>Delete</ConfirmButton>
                </form>
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}
