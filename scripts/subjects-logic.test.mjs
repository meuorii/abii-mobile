import assert from "node:assert/strict";
import { test } from "node:test";
import { choosable, enumerationText, matches, saveCards, uuid } from "../src/subjects/logic.ts";


test("search matches any part of the name, ignoring case", () => {
  assert.equal(matches("Cell Structure", " struct "), true);
  assert.equal(matches("Cell Structure", "atom"), false);
  assert.equal(matches("Cell Structure", ""), true);
});

test("only clean imported cards can be chosen and duplicates start unticked", () => {
  const cards = [
    { id: "1", duplicate: null },
    { id: "2", duplicate: "potential" },
    { id: "3", duplicate: null, supportIssue: { error: "x" } },
  ];
  assert.deepEqual(choosable(cards), { allowed: ["1", "2"], selected: ["1"] });
});

test("saving sends only the chosen cards and only the fields the server reads", () => {
  const cards = [{ id: "1", question: "q", answer: "a", flashcardType: "standard", source: "row 1", excerpt: "", duplicate: null }, { id: "2" }];
  assert.deepEqual(Object.keys(saveCards(cards, ["1"])[0]).includes("source"), false);
  assert.equal(saveCards(cards, ["1"]).length, 1);
});

test("job ids are version 4 UUIDs", () => {
  assert.match(uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(uuid(), uuid());
});
