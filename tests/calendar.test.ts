import test from "node:test";
import assert from "node:assert/strict";
import { buildEvents, range, shift, type Sources } from "../src/lib/calendar.ts";
import { todayIn } from "../src/lib/dates.ts";
import { parseSelection } from "../src/lib/organise.ts";
import { keptMonthDay, occurrences, type Rule } from "../src/lib/recurrence.ts";
import { parseSeries, repeatOf } from "../src/lib/series.ts";

// 7 December 2026 is a Monday.
const rule = (r: Partial<Rule>): Rule => ({ frequency: "daily", every: 1, weekdays: [], start_date: "2026-12-07", end_date: null, ...r });

test("daily, with interval and end date", () => {
  assert.deepEqual(occurrences(rule({ end_date: "2026-12-09" }), "2026-12-01", "2026-12-31"), ["2026-12-07", "2026-12-08", "2026-12-09"]);
  assert.deepEqual(occurrences(rule({ every: 3 }), "2026-12-11", "2026-12-17"), ["2026-12-13", "2026-12-16"]);
});
test("weekly and selected weekdays", () => {
  assert.deepEqual(occurrences(rule({ frequency: "weekly", weekdays: [1] }), "2026-12-01", "2026-12-25"), ["2026-12-07", "2026-12-14", "2026-12-21"]);
  assert.deepEqual(occurrences(rule({ frequency: "weekly", every: 2, weekdays: [1, 5] }), "2026-12-07", "2026-12-27"), ["2026-12-07", "2026-12-11", "2026-12-21", "2026-12-25"]);
});
test("monthly clamps to short months, including leap years, and recovers", () => {
  const r = rule({ frequency: "monthly", start_date: "2027-12-31" });
  assert.deepEqual(occurrences(r, "2027-12-01", "2028-04-30"), ["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]);
  assert.deepEqual(occurrences(rule({ frequency: "monthly", every: 2 }), "2026-12-01", "2027-04-30"), ["2026-12-07", "2027-02-07", "2027-04-07"]);
});
test("a split monthly series keeps its intended day", () => {
  const old = rule({ frequency: "monthly", start_date: "2027-01-31" });
  const month_day = keptMonthDay(old, { ...old, start_date: "2027-02-28" });
  assert.equal(month_day, 31);
  assert.deepEqual(occurrences({ ...old, start_date: "2027-02-28", month_day }, "2027-02-01", "2027-04-30"), ["2027-02-28", "2027-03-31", "2027-04-30"]);
  assert.equal(keptMonthDay(old, { ...old, start_date: "2027-03-05" }), null);
});
test("clock changes and timezones don't move calendar dates", () => {
  assert.equal(occurrences(rule({ start_date: "2027-03-27" }), "2027-03-27", "2027-03-30").length, 4);
  const instant = new Date("2026-12-31T20:00:00Z");
  assert.equal(todayIn("Asia/Kolkata", instant), "2027-01-01");
  assert.equal(todayIn("America/New_York", instant), "2026-12-31");
});
test("views and navigation", () => {
  assert.deepEqual(range("week", "2026-12-24"), { from: "2026-12-21", to: "2026-12-27" });
  assert.deepEqual(range("month", "2026-12-24"), { from: "2026-11-30", to: "2027-01-03" });
  assert.equal(shift("month", "2027-01-31", 1), "2027-02-01");
  assert.equal(shift("month", "2027-01-15", -1), "2026-12-01");
  assert.equal(shift("day", "2026-12-31", 1), "2027-01-01");
});
test("series form", () => {
  const f = new FormData();
  Object.entries({ title: "x", repeat: "weekly", start_date: "2026-12-09" }).forEach(([k, v]) => f.set(k, v));
  const weekly = parseSeries(f).data!;
  assert.deepEqual(weekly.weekdays, [3]);
  assert.equal(repeatOf(weekly), "weekly");
  f.set("repeat", "days");
  assert.ok(parseSeries(f).error);
  f.set("repeat", "custom"); f.set("every", "0"); f.set("unit", "daily");
  assert.ok(parseSeries(f).error);
});
test("events come from records, without doubling or showing organised items", () => {
  const off = { hidden_at: null, archived_at: null };
  const series = { id: "s", title: "Water plants", description: "", priority: "medium" as const, category: "", tags: [], goal_id: null, ...off, ...rule({}) };
  const sources: Sources = {
    series: [series],
    skips: [{ series_id: "s", day: "2026-12-08" }],
    // The 9th was moved to the 11th.
    tasks: [{ id: "t", title: "Water plants", start_date: null, due_date: "2026-12-11", completed_at: null, series_id: "s", occurrence_date: "2026-12-09", ...off }],
    goals: [{ id: "g", title: "Hidden goal", target_date: "2026-12-08", completed_at: null, hidden_at: "x", archived_at: null, goal_milestones: [] }],
    habits: [{ id: "h", title: "Read", frequency: "days", days: [1], created_on: "2026-12-01", habit_checkins: [], ...off }],
  };
  const got = buildEvents(sources, "2026-12-07", "2026-12-11").map((e) => `${e.day.slice(8)} ${e.kind} ${e.title}`);
  assert.deepEqual(got, ["07 repeat Water plants", "07 habit Read", "10 repeat Water plants", "11 repeat Water plants", "11 repeat Water plants"]);
  assert.equal(buildEvents({ ...sources, series: [{ ...series, archived_at: "x" }] }, "2026-12-07", "2026-12-11").filter((e) => e.kind === "repeat").length, 0);
});
test("an archived series keeps completed history", () => {
  const off = { hidden_at: null, archived_at: null };
  const series = { id: "s", title: "x", description: "", priority: "low" as const, category: "", tags: [], goal_id: null, ...rule({}), hidden_at: null, archived_at: "now" };
  const done = { id: "t", title: "x", start_date: null, due_date: "2026-12-07", completed_at: "y", series_id: "s", occurrence_date: "2026-12-07", ...off };
  assert.equal(buildEvents({ series: [series], skips: [], tasks: [done], goals: [], habits: [] }, "2026-12-07", "2026-12-09").length, 1);
});
test("bulk selection is validated", () => {
  const id = "00000000-0000-0000-0000-000000000001";
  assert.deepEqual(parseSelection([`task:${id}`, `series:${id}`]), { task: [id], series: [id] });
  assert.throws(() => parseSelection([`profiles:${id}`]));
  assert.throws(() => parseSelection(["task:1"]));
});
