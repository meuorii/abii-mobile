import assert from "node:assert/strict";
import { test } from "node:test";
import { fullTime, GROUPS, readPreferences, SETTINGS, settingsPatch, typedTime } from "../src/notifications/preferences.ts";

const saved = { ...Object.fromEntries(Object.keys(SETTINGS).map((key) => [key, true])), dailyStudyTime: "19:30" };

test("every setting is in exactly one group", () => {
  assert.deepEqual(GROUPS.flatMap((group) => group.types).sort(), Object.keys(SETTINGS).sort());
});

test("only changed fields are sent", () => {
  assert.deepEqual(settingsPatch(saved, { ...saved }), {});
  assert.deepEqual(settingsPatch(saved, { ...saved, whats_new: false }), { notifications: { whats_new: false } });
  assert.deepEqual(settingsPatch(saved, { ...saved, dailyStudyTime: "07:00" }), { dailyStudyTime: "07:00" });
});

test("account security and a bad time are never sent", () => {
  assert.deepEqual(settingsPatch(saved, { ...saved, account_security: false, dailyStudyTime: "25:00" }), {});
});

test("typing a time adds the colon", () => {
  assert.deepEqual(["1", "19", "730", "1930", "19:30", "ab19305"].map(typedTime), ["1", "19", "7:30", "19:30", "19:30", "19:30"]);
  assert.equal(fullTime("7:30"), "07:30");
});

test("a reply that is missing fields is refused", () => {
  assert.equal(readPreferences({ preferences: { ...saved, account_security: false } }).account_security, true);
  assert.throws(() => readPreferences({ preferences: { whats_new: true } }));
  assert.throws(() => readPreferences(null));
});
