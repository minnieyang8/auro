import test from "node:test";
import assert from "node:assert/strict";
import { likePattern, parseTask } from "../src/lib/tasks.ts";
import { isUuid } from "../src/lib/organise.ts";

const form = (v: Record<string, string>) => { const f = new FormData(); for (const [k, x] of Object.entries(v)) f.set(k, x); return f; };

test("a minimal task gets defaults", () => {
  assert.deepEqual(parseTask(form({ title: " Read " })), { data: { title: "Read", description: "", priority: "medium", start_date: null, due_date: null, category: "", tags: [], goal_id: null } });
});
test("tags are trimmed and deduplicated", () => {
  const r = parseTask(form({ title: "x", tags: "a, b ,a,," }));
  assert.ok("data" in r); assert.deepEqual(r.data.tags, ["a", "b"]);
});
test("bad input is rejected", () => {
  const bad: Record<string, string>[] = [{ title: "" }, { title: "x", due_date: "2026-02-30" },
    { title: "x", start_date: "2026-03-02", due_date: "2026-03-01" }, { title: "x", priority: "urgent" }];
  for (const v of bad) assert.ok("error" in parseTask(form(v)));
});
test("search and id helpers", () => {
  assert.equal(likePattern("50%_a"), "%50\\%\\_a%");
  assert.equal(isUuid("../etc"), false);
});
