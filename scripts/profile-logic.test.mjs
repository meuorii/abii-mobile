import assert from "node:assert/strict";
import { test } from "node:test";
import { badgeSummary, filterBadges, memberSince, nameProblem, passwordProblem, photoUpload, searchTimezones, validTarget } from "../src/profile/logic.ts";

test("a name is 1 to 80 characters, like the web", () => {
  assert.ok(nameProblem("   "));
  assert.ok(nameProblem("a".repeat(81)));
  assert.equal(nameProblem(" Kian "), "");
});

test("a new password needs 8 to 128 characters and a matching confirmation", () => {
  assert.ok(passwordProblem("", "12345678", "12345678"));
  assert.ok(passwordProblem("old", "1234567", "1234567"));
  assert.equal(passwordProblem("old", "12345678", "12345679"), "The new passwords do not match.");
  assert.equal(passwordProblem("old", "12345678", "12345678"), "");
});

test("the subject target is a whole number from 1 to 100", () => {
  assert.deepEqual(["1", "100", "0", "101", "2.5", ""].map(validTarget), [true, true, false, false, false, false]);
});

test("member since reads as a date", () => {
  assert.equal(memberSince("2026-03-05T12:00:00.000Z"), "March 5, 2026");
  assert.equal(memberSince("nope"), "");
});

test("time zones are searched by city or id", () => {
  const zones = ["Asia/Manila", "America/New_York", "UTC"];
  assert.deepEqual(searchTimezones(zones, "new york"), ["America/New_York"]);
  assert.deepEqual(searchTimezones(zones, "asia"), ["Asia/Manila"]);
  assert.deepEqual(searchTimezones(zones, " "), zones);
});

const badge = (unlocked, rarity) => ({ unlocked, rarity });

test("badges are counted by rarity and filtered by status", () => {
  const badges = [badge(true, "common"), badge(false, "common"), badge(false, "rare")];
  assert.deepEqual(badgeSummary(badges), { earned: 1, total: 3, percent: 33, rarities: [["common", 1, 2], ["rare", 0, 1]] });
  assert.equal(filterBadges(badges, "locked", "common").length, 1);
  assert.equal(filterBadges(badges, "all", "all").length, 3);
});

test("a picked photo becomes a data URL the server accepts", () => {
  assert.deepEqual(photoUpload("/9j/AAAA"), { image: "data:image/jpeg;base64,/9j/AAAA" });
  assert.deepEqual(photoUpload("iVBORAAA"), { image: "data:image/png;base64,iVBORAAA" });
  assert.deepEqual(photoUpload("UklGRAAA"), { image: "data:image/webp;base64,UklGRAAA" });
  assert.ok(photoUpload("R0lGODlh").error);
  assert.ok(photoUpload(null).error);
});

test("a photo over 1 MB is stopped before upload", () => {
  assert.ok(photoUpload(`/9j/${"A".repeat(1_400_000)}`).error);
  assert.ok(photoUpload(`/9j/${"A".repeat(1_396_000)}`).image);
});
