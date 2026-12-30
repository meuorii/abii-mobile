import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";
import { hasUsedApp, needsOnboarding, seenFlag } from "../src/onboarding/logic.ts";

// The mascot files import each other without ".ts", as Metro allows.
register(`data:text/javascript,export async function resolve(s, c, next) { try { return await next(s, c); } catch (e) { if (s.startsWith(".")) return next(s + ".ts", c); throw e; } }`);
const { onboardingAbii, ONBOARDING_LOOP, SCENES } = await import("../src/mascot/onboarding-scene.ts");

test("onboarding shows only to a signed-out person who has not seen it", () => {
  assert.equal(needsOnboarding("signedOut", false, false), true);
  assert.equal(needsOnboarding("signedOut", false, true), false);
  assert.equal(needsOnboarding("signedOut", true, false), false);
  assert.equal(needsOnboarding("signedOut", false, null), false);
  for (const status of ["loading", "offline", "signedIn"]) assert.equal(needsOnboarding(status, false, false), false);
});

test("a login, or a lost one, counts as having used the app", () => {
  assert.equal(hasUsedApp("signedIn", false), true);
  assert.equal(hasUsedApp("signedOut", true), true);
  assert.equal(hasUsedApp("signedOut", false), false);
});

test("the flag is remembered, and a broken store never throws", async () => {
  const saved = new Map();
  const store = { getItemAsync: async (key) => saved.get(key) ?? null, setItemAsync: async (key, value) => void saved.set(key, value) };
  assert.equal(await seenFlag(store).read(), false);
  await seenFlag(store).write(true);
  assert.equal(await seenFlag(store).read(), true);
  assert.deepEqual([...saved.keys()], ["abii.onboarded"]);

  const fail = async () => { throw new Error("keystore"); };
  const broken = seenFlag({ getItemAsync: fail, setItemAsync: fail });
  assert.equal(await broken.read(), false);
  await broken.write(true);
  assert.equal(await broken.read(), true);
});

// Sine of a full turn leaves "-0.00" where the start has "0.00".
const same = (xml) => xml.replace(/-(0(\.0+)?)(?![.\d])/g, "$1");

for (const name of ["create", "review", "grow"]) {
  test(`the ${name} loop ends where it starts`, () => {
    const at = (t) => [onboardingAbii(name, t), SCENES[name].life(t), SCENES[name].props(t)].map(same);
    assert.deepEqual(at(ONBOARDING_LOOP), at(0));
  });
}
