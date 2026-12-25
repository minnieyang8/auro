import { isUuid } from "./organise.ts";

export const SOURCES = { lecture: "Lecture notes", faculty: "Faculty notes", prescribed: "Prescribed text", supplementary: "Supplementary", personal: "Personal notes" } as const;
export const UNIT_KINDS = { semester: "Semester", course: "Course", module: "Module", topic: "Topic" } as const;
export const CHILD = { semester: "course", course: "module", module: "topic", topic: null } as const;

export type Unit = { id: string; kind: keyof typeof UNIT_KINDS; name: string; parent_id: string | null };
export type Note = {
  id: string; title: string; body: string; source: keyof typeof SOURCES; unit_id: string | null;
  updated_at: string; hidden_at: string | null; archived_at: string | null;
};

/** "Semester 2 › English › Module 1" for every unit, in outline order. */
export function unitPaths(units: Unit[]): { id: string; path: string; depth: number; unit: Unit }[] {
  const out: { id: string; path: string; depth: number; unit: Unit }[] = [];
  const walk = (parent: string | null, prefix: string, depth: number) => {
    for (const unit of units.filter((u) => u.parent_id === parent).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
      const path = prefix ? `${prefix} › ${unit.name}` : unit.name;
      out.push({ id: unit.id, path, depth, unit });
      walk(unit.id, path, depth + 1);
    }
  };
  walk(null, "", 0);
  return out;
}

/** A unit and everything under it, so filtering by a course includes its topics. */
export function withDescendants(units: Unit[], id: string): string[] {
  return [id, ...units.filter((u) => u.parent_id === id).flatMap((u) => withDescendants(units, u.id))];
}

export function parseNote(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title"), body = text("body"), source = text("source") || "personal", unit_id = text("unit_id") || null;
  if (!title || title.length > 200) return { error: "Give the note a title of up to 200 characters." };
  if (body.length > 50000) return { error: "Notes are limited to 50,000 characters." };
  if (!Object.hasOwn(SOURCES, source)) return { error: "Choose a source type." };
  if (unit_id && !isUuid(unit_id)) return { error: "Choose a course or topic from the list." };
  return { data: { title, body, source, unit_id } };
}
