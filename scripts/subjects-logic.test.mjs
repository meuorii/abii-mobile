import assert from "node:assert/strict";
import { test } from "node:test";
import { cardPayload, choosable, enumerationText, matches, saveCards, uuid } from "../src/subjects/logic.ts";

const base = { type: "standard", question: " Q? ", answer: " A ", hint: " h ", explanation: "", topicId: "t1" };

test("search matches any part of the name, ignoring case", () => {
  assert.equal(matches("Cell Structure", " struct "), true);
  assert.equal(matches("Cell Structure", "atom"), false);
  assert.equal(matches("Cell Structure", ""), true);
});

test("a standard card is trimmed and needs a topic, question and answer", () => {
  assert.deepEqual(cardPayload(base).payload, { topicId: "t1", flashcardType: "standard", question: "Q?", answer: "A", hint: "h", explanation: "" });
  assert.equal(cardPayload({ ...base, topicId: "" }).field, "topic");
  assert.equal(cardPayload({ ...base, question: "  " }).field, "question");
  assert.equal(cardPayload({ ...base, answer: "" }).field, "answer");
});

test("enumeration needs 2 to 10 unique lines without commas or semicolons", () => {
  const items = (answer) => cardPayload({ ...base, type: "items", answer });
  assert.equal(items("one\n\n two ").payload.answer, "one\ntwo");
  assert.equal(items("one").field, "answer");
  assert.equal(items("one\nOne").field, "answer");
  assert.equal(items("a, b\nc").field, "answer");
  assert.equal(items(Array.from({ length: 11 }, (_, i) => `i${i}`).join("\n")).field, "answer");
});

test("unchanged enumeration keeps its stored separators, so mastery is not reset", () => {
  const original = { flashcardType: "items", answer: "red; green" };
  assert.equal(enumerationText(original.answer), "red\ngreen");
  assert.equal(cardPayload({ ...base, type: "items", answer: "red\ngreen" }, original).payload.answer, "red; green");
});

test("switching a card to enumeration clears its custom choices", () => {
  const original = { flashcardType: "standard", answer: "A", choiceMode: "custom", supportedReviewTypes: ["identification"] };
  const { payload } = cardPayload({ ...base, type: "items", answer: "a\nb" }, original);
  assert.equal(payload.choiceMode, "automatic");
  assert.deepEqual(payload.customDistractors, []);
  assert.ok("supportedReviewTypes" in payload && payload.supportedReviewTypes === undefined);
  assert.equal("choiceMode" in cardPayload(base, original).payload, false);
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
