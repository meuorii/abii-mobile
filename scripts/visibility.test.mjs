import assert from "node:assert/strict";
import { test } from "node:test";
import { atEnd, isSeen } from "../src/visibility.ts";

const need = { share: 0.4, most: 72 };
// An 800 high screen with a 112 high tab bar space: the fold is at 688.
const view = { height: 800, content: 3000, offset: 0, cover: 112 };
const seen = (top, height = 200, over = {}) => isSeen({ top, height }, { ...view, ...over }, need);

test("above the fold", () => assert.equal(seen(100), true));
test("under the tab bar stays hidden", () => assert.equal(seen(700), false));
test("partly visible needs 72px of a tall card", () => {
  assert.equal(seen(616), true);
  assert.equal(seen(617), false);
});
test("a small block needs 40% of itself", () => {
  assert.equal(seen(672, 40), true);
  assert.equal(seen(673, 40), false);
});
test("a very tall block does not need 40%", () => assert.equal(seen(600, 4000), true));
test("the last item shows at the end even under the bar", () => {
  assert.equal(seen(760, 30, { offset: 2200 }), true);
  assert.equal(seen(760, 30, { offset: 2100 }), false);
  assert.equal(seen(900, 30, { offset: 2200 }), false);
});
test("a screen that cannot scroll shows everything on it", () => assert.equal(seen(750, 40, { content: 800 }), true));
test("scrolled past is shown", () => assert.equal(seen(-900), true));
test("the keyboard makes the area shorter", () => assert.equal(seen(500, 100, { height: 500 }), false));
test("nothing shows before the screen is measured", () => {
  assert.equal(seen(10, 100, { height: 0 }), false);
  assert.equal(atEnd({ ...view, content: 0 }), false);
});
