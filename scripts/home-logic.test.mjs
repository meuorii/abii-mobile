import assert from "node:assert/strict";
import { test } from "node:test";
import { fitCalendar, greeting, heatLevel, monthName, shiftMonth, todayReview } from "../src/home/logic.ts";

test("greeting follows the hour, like the web", () => {
  assert.equal(greeting(0), "Good morning");
  assert.equal(greeting(12), "Good afternoon");
  assert.equal(greeting(18), "Good evening");
});

test("today's review is due, caught up or empty", () => {
  assert.deepEqual(todayReview({ totalCards: 5, dueCount: 1 }), { state: "due", unit: "card due for review" });
  assert.equal(todayReview({ totalCards: 5, dueCount: 3 }).unit, "cards due for review");
  assert.equal(todayReview({ totalCards: 5, dueCount: 0 }).state, "caught-up");
  assert.equal(todayReview({ totalCards: 0, dueCount: 0 }).state, "empty");
});

test("months move across years", () => {
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(monthName("2026-12"), "December 2026");
});

test("heat levels match the web", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(heatLevel), [0, 1, 2, 3, 3, 4, 4]);
});

test("the heatmap fits as many months as the width allows, like the web", () => {
  const data = { month: "2026-12", start: "2026-01-01", end: "2026-12-31" };
  const wide = fitCalendar(data, 255);
  assert.equal(wide.days.at(-1).date, "2026-12-30");
  assert.equal(wide.days[0].date, "2026-10-01");
  assert.ok(wide.cell >= 14 && wide.cell * wide.weeks + 3 * (wide.weeks - 1) <= 255.001);
  assert.equal(fitCalendar(data, 1000).days[0].date, "2026-07-01"); // never more than 6 months
  assert.deepEqual(wide.days.find((day) => day.date === "2026-10-04"), { date: "2026-10-04", week: 1, weekday: 0 });
});

test("a short history does not make giant cells", () => {
  const short = fitCalendar({ month: "2026-01", start: "2026-01-01", end: "2026-01-08" }, 255);
  assert.equal(short.cell, 24);
});
