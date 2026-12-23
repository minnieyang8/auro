import test from "node:test";
import assert from "node:assert/strict";
import { cleanEmail, parseProfile, safeNext } from "../src/lib/validation.ts";

const form = (v: Record<string, string>) => { const f = new FormData(); for (const [k, x] of Object.entries(v)) f.set(k, x); return f; };

test("email", () => { assert.equal(cleanEmail(" A@B.co "), "a@b.co"); assert.equal(cleanEmail("nope"), null); });
test("profile", () => {
  assert.deepEqual(parseProfile(form({ username: "Arya_1" })), { data: { username: "arya_1", display_name: "", bio: "" } });
  assert.ok("error" in parseProfile(form({ username: "a b" })));
  assert.ok("error" in parseProfile(form({ bio: "x".repeat(281) })));
});
test("redirects stay on this site", () => {
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", null]) assert.equal(safeNext(bad), "/auro");
  assert.equal(safeNext("/reset-password"), "/reset-password");
});
