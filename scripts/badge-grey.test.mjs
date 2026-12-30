import assert from "node:assert/strict";
import { test } from "node:test";
import { grey } from "../src/badges/grey.ts";

test("turns every colour in a drawing into a grey of the same lightness", () => {
  assert.equal(grey('<path fill="#ffffff" stroke="#000000"/>'), '<path fill="#ffffff" stroke="#000000"/>');
  assert.equal(grey('<stop stop-color="#f4527f"/>'), '<stop stop-color="#787878"/>');
});

test("leaves gradient references alone", () => {
  assert.equal(grey('<path fill="url(#abii-badge-face)"/>'), '<path fill="url(#abii-badge-face)"/>');
});
