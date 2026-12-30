import assert from "node:assert/strict";
import { test } from "node:test";
import { cached, clearCache, load } from "../src/lib/cache.ts";

test("a loaded path is remembered for the next screen", async () => {
  clearCache();
  await load("/a", async () => 1);
  assert.equal(cached("/a"), 1);
});

test("two screens asking at once share one request", async () => {
  clearCache();
  let calls = 0;
  const read = async () => ++calls;
  assert.deepEqual(await Promise.all([load("/b", read), load("/b", read)]), [1, 1]);
  assert.equal(await load("/b", read), 2); // a later reload asks again
});

test("signing out forgets everything, including replies still on the way", async () => {
  clearCache();
  let finish;
  const slow = load("/c", () => new Promise((resolve) => { finish = resolve; }));
  clearCache();
  finish("old account");
  await slow;
  assert.equal(cached("/c"), undefined);
});

test("a failed request is not remembered", async () => {
  clearCache();
  await assert.rejects(load("/d", async () => { throw new Error("no"); }));
  assert.equal(await load("/d", async () => 3), 3);
});

test("a reload after a save never reuses the older request, or keeps its reply", async () => {
  clearCache();
  let finishOld;
  const old = load("/e", () => new Promise((resolve) => { finishOld = resolve; }));
  assert.equal(await load("/e", async () => "after save", true), "after save");
  finishOld("before save");
  await old;
  assert.equal(cached("/e"), "after save");
});
