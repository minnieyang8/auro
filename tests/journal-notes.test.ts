import assert from "node:assert/strict";
import { test } from "node:test";
import { monthRange, parseEntry } from "../src/lib/journal.ts";
import { parseNote, unitPaths, withDescendants, type Unit } from "../src/lib/notes.ts";
import { KINDS, parseSelection } from "../src/lib/organise.ts";

const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };

test("journal entries need a real date and some writing", () => {
  assert.equal(parseEntry(form({ entry_date: "2026-02-30", body: "x" })).error, "Choose a date.");
  assert.equal(parseEntry(form({ entry_date: "2026-12-25", body: "  " })).error, "Write something first.");
  assert.ok(parseEntry(form({ entry_date: "2026-12-25", body: "x", mood: "9" })).error);
  assert.ok(parseEntry(form({ entry_date: "2026-12-25", body: "x", kind: "constructor" })).error);
  const ok = parseEntry(form({ entry_date: "2026-12-25", body: " hello " })).data!;
  assert.deepEqual([ok.title, ok.body, ok.mood, ok.kind], ["Entry, 2026-12-25", "hello", null, "daily"]);
});

test("month filter covers whole months, including leap years", () => {
  assert.deepEqual(monthRange("2028-02"), { from: "2028-02-01", to: "2028-02-29" });
  assert.deepEqual(monthRange("2026-12"), { from: "2026-12-01", to: "2026-12-31" });
  assert.equal(monthRange("2026-13"), null);
});

test("units form an outline and filtering includes everything underneath", () => {
  const u = (id: string, name: string, parent_id: string | null, kind: Unit["kind"]): Unit => ({ id, name, parent_id, kind });
  const units = [u("t", "Topic", "m", "topic"), u("m", "Module 1", "c", "module"), u("c", "English", "s", "course"), u("s", "Semester 2", null, "semester"), u("o", "Other", null, "course")];
  assert.equal(unitPaths(units).find((x) => x.id === "t")!.path, "Semester 2 › English › Module 1 › Topic");
  assert.deepEqual(withDescendants(units, "c"), ["c", "m", "t"]);
});

test("notes need a title, a known source and a valid link", () => {
  assert.ok(parseNote(form({ title: "" })).error);
  assert.ok(parseNote(form({ title: "x", source: "rumour" })).error);
  assert.ok(parseNote(form({ title: "x", unit_id: "1" })).error);
  assert.equal(parseNote(form({ title: "x" })).data!.unit_id, null);
});

test("journal and notes use the shared hide, archive and delete system, on separate tables", () => {
  assert.notEqual(KINDS.journal.table, KINDS.note.table);
  const id = "00000000-0000-0000-0000-000000000001";
  assert.deepEqual(parseSelection([`journal:${id}`, `note:${id}`]), { journal: [id], note: [id] });
});
