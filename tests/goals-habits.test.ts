import test from "node:test";
import assert from "node:assert/strict";
import { todayIn } from "../src/lib/dates.ts";
import { goalProgress, parseGoal } from "../src/lib/goals.ts";
import { dueToday, parseHabit, streaks, type Schedule } from "../src/lib/habits.ts";

const daily: Schedule = { frequency: "days", days: [0, 1, 2, 3, 4, 5, 6], weekly_target: 3 };

test("today follows the user's timezone", () => {
  const now = new Date("2026-12-23T20:00:00Z");
  assert.equal(todayIn("Asia/Kolkata", now), "2026-12-24");
  assert.equal(todayIn("UTC", now), "2026-12-23");
  assert.equal(todayIn("Not/AZone", now), "2026-12-23");
});
test("daily streak survives an unfinished today but not a missed day", () => {
  assert.equal(streaks(daily, ["2026-12-22", "2026-12-23"], "2026-12-24").current, 2);
  assert.equal(streaks(daily, ["2026-12-21", "2026-12-22"], "2026-12-24").current, 0);
  assert.equal(streaks(daily, ["2026-12-21", "2026-12-22"], "2026-12-24").best, 2);
});
test("unscheduled days do not break a streak", () => {
  // 18 December 2026 is a Friday, 21 December a Monday.
  const weekdays: Schedule = { ...daily, days: [1, 2, 3, 4, 5] };
  assert.equal(streaks(weekdays, ["2026-12-18", "2026-12-21"], "2026-12-21").current, 2);
  assert.equal(dueToday(weekdays, [], "2026-12-20"), false);
});
test("weekly streak counts weeks that met the target", () => {
  const twice: Schedule = { frequency: "weekly", days: [], weekly_target: 2 };
  const done = ["2026-12-07", "2026-12-09", "2026-12-15", "2026-12-16", "2026-12-21"];
  assert.deepEqual(streaks(twice, done, "2026-12-24"), { current: 2, best: 2, unit: "week" });
  assert.equal(dueToday(twice, done, "2026-12-24"), true);
});
test("goal progress and validation", () => {
  assert.equal(goalProgress({ progress: 40, completed_at: null, goal_milestones: [] }), 40);
  assert.equal(goalProgress({ progress: 40, completed_at: null, goal_milestones: [{ id: "1", title: "a", done: true }, { id: "2", title: "b", done: false }] }), 50);
  const f = new FormData(); f.set("title", "x"); f.set("progress", "101");
  assert.ok("error" in parseGoal(f));
  const h = new FormData(); h.set("title", "x");
  assert.ok(parseHabit(h).error);
});
