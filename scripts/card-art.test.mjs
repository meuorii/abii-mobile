import assert from "node:assert/strict";
import { test } from "node:test";
import { BOOK, DECK, sheetTilt } from "../src/subjects/card-art.ts";

test("a tall flashcard tilts less, so its corners stay inside the margin", () => {
  assert.equal(sheetTilt(0), 2.6);
  assert.equal(sheetTilt(190), 2.6);
  assert.equal(sheetTilt(500), 1);
  for (const height of [150, 300, 600, 1200]) assert.ok((height / 2) * Math.sin((sheetTilt(height) * Math.PI) / 180) < 6);
});

test("held poses open further than resting ones", () => {
  assert.ok(BOOK.open < 0);
  assert.ok(DECK.held.turn > DECK.rest.turn && DECK.held.far > DECK.rest.far && DECK.held.lift < 0);
});
