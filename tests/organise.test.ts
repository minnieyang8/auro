import test from "node:test";
import assert from "node:assert/strict";
import { applyView, patchFor, toView, type View } from "../src/lib/organise.ts";

test("changes", () => {
  assert.deepEqual(patchFor("hide", "T"), { hidden_at: "T" });
  assert.deepEqual(patchFor("restore"), { archived_at: null, hidden_at: null });
  assert.equal(patchFor("drop"), null);
  assert.equal(toView("nope"), "active");
});
test("each view filters so items appear in exactly one", () => {
  const run = (view: View) => {
    const calls: string[] = [];
    const q = { is(c: string) { calls.push(`${c} null`); return q; }, not(c: string) { calls.push(`${c} set`); return q; } };
    applyView(q, view);
    return calls;
  };
  assert.deepEqual(run("active"), ["archived_at null", "hidden_at null"]);
  assert.deepEqual(run("hidden"), ["archived_at null", "hidden_at set"]);
  assert.deepEqual(run("archived"), ["archived_at set"]);
});
