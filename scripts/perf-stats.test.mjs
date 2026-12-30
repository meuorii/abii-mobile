import assert from "node:assert/strict";
import { test } from "node:test";
import { createStats, missedFrames } from "../src/perf/stats.ts";

test("missed frames are counted against 60 fps", () => {
  assert.equal(missedFrames(16.7), 0);
  assert.equal(missedFrames(33.4), 1);
  assert.equal(missedFrames(100), 5);
  assert.equal(missedFrames(5000), 0);
});

test("one line per animation with averages, worst and achieved fps", () => {
  const stats = createStats();
  stats.build("abii:idle", 2);
  stats.build("abii:idle", 4);
  const sample = { target: 30, parse: 10, commit: 20, chars: 2048, nodes: 50 };
  stats.frame("abii:idle", sample);
  stats.frame("abii:idle", { ...sample, parse: 14, gap: 50 });
  // A long stop must not pull the fps down.
  stats.frame("abii:idle", { ...sample, parse: 12, gap: 9000 });
  assert.deepEqual(stats.lines(), ["abii:idle | fps 20.0/30 | build 3.0/4ms | parse 12.0/14ms | commit 20.0/20ms | 2.0KB 50 nodes | frames 3"]);
  stats.clear();
  assert.deepEqual(stats.lines(), []);
});
