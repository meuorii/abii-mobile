import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, createCover, createFrameCache, createGovernor, createHold, createSlots, loopTime, sameProps } from "../src/mascot/pacing.ts";

test("a held clock resumes from the same pose", () => {
  const hold = createHold();
  let played = 0;
  let now = 0;
  const run = (frames) => { for (let i = 0; i < frames; i += 1) { now += 20; played = advance(played, 20, hold.isHeld(now)); } };
  run(10);
  const before = played;
  hold.hold(now, 200);
  run(9);
  assert.equal(played, before);
  run(2);
  // It ends by itself, and continues with one normal step.
  assert.ok(played - before <= 0.041);
});

test("loop times repeat exactly and stay within half a frame", () => {
  for (const [duration, fps] of [[6, 30], [3.2, 30], [3.6, 12], [6, 24]]) {
    for (let t = 0; t < duration; t += 0.013) {
      const first = loopTime(t, duration, fps);
      assert.equal(loopTime(t + duration * 3, duration, fps), first);
      const away = Math.abs(first - t);
      assert.ok(Math.min(away, duration - away) <= 0.51 / fps);
    }
  }
});

/** `seconds` of JS frames that are `gap` ms apart. */
function feed(governor, from, seconds, gap) {
  let now = from;
  while (now < from + seconds * 1000) governor.sample((now += gap));
  return now;
}

test("the rate drops under load, and only rises after a long smooth stretch", () => {
  const governor = createGovernor();
  let now = feed(governor, 0, 3, 16.7);
  assert.equal(governor.rate(30), 30);
  now = feed(governor, now, 3, 34);
  assert.equal(governor.rate(30), 24);
  now = feed(governor, now, 4, 34);
  assert.equal(governor.rate(30), 20);
  assert.equal(governor.rate(12), 12);
  now = feed(governor, now, 5, 16.7);
  assert.equal(governor.rate(30), 20);
  now = feed(governor, now, 20, 16.7);
  assert.equal(governor.rate(30), 30);
  // One long pause is not slowness.
  feed(governor, now + 9000, 1, 16.7);
  assert.equal(governor.rate(30), 30);
});

test("the frame cache never passes its limit and keeps frames in use", () => {
  const cache = createFrameCache(10, 1000);
  cache.set("aaaa", 1, 0);
  cache.set("bbbb", 2, 0);
  cache.set("cccc", 3, 10);
  assert.equal(cache.size(), 8);
  assert.equal(cache.get("cccc", 10), undefined);
  assert.equal(cache.get("aaaa", 1500), 1);
  cache.set("cccc", 3, 1600);
  assert.equal(cache.get("bbbb", 1600), undefined);
  assert.equal(cache.get("aaaa", 1600), 1);
  assert.equal(cache.get("cccc", 1600), 3);
  cache.set("d".repeat(11), 4, 9000);
  assert.ok(cache.size() <= 10);
});

test("only so many move at once, and a waiting one takes the free place", () => {
  const slots = createSlots(2);
  const [a, b, c] = [{}, {}, {}];
  [a, b, c].forEach((owner) => slots.request(owner));
  assert.deepEqual([a, b, c].map(slots.slotOf), [0, 1, -1]);
  slots.release(a);
  assert.deepEqual([a, b, c].map(slots.slotOf), [-1, 1, 0]);
});

test("sheets are counted", () => {
  const cover = createCover();
  const close = cover.add();
  assert.equal(cover.count(), 1);
  close();
  assert.equal(cover.count(), 0);
});

test("same props ignore a new but equal style object", () => {
  assert.ok(sameProps({ xml: "a", style: { left: 1 } }, { xml: "a", style: { left: 1 } }));
  assert.ok(!sameProps({ xml: "a", style: { left: 1 } }, { xml: "a", style: { left: 2 } }));
  assert.ok(!sameProps({ xml: "a" }, { xml: "b" }));
});
