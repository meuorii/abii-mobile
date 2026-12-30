import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createDraft, validateDraft } from "../src/web/flashcard-draft.ts";
import { structuredPrompt } from "../src/web/structured-prompt.ts";

const card = { flashcardType: "standard", topicId: "t", question: "Which verb agrees with a plural subject?", answer: "are", hint: "", explanation: "" };
const custom = { ...card, choiceMode: "custom", customDistractors: ["is", "was", "am"], supportedReviewTypes: ["multiple-choice"] };

test("editing another field keeps the custom choices", () => {
  const { payload } = validateDraft({ ...createDraft(custom), hint: "Count the subjects." }, ["t"], custom);
  assert.equal(payload.choiceMode, "custom");
  assert.deepEqual(payload.customDistractors, custom.customDistractors);
});

test("errors point at the field", () => {
  const draft = createDraft(card);
  assert.equal(validateDraft({ ...draft, topicId: "" }, ["t"]).field, "topic");
  assert.equal(validateDraft({ ...draft, question: " " }, ["t"]).field, "question");
  assert.equal(validateDraft({ ...draft, choiceMode: "custom", customDistractors: ["is", "is", "am"] }, ["t"]).field, "choices");
  assert.equal(validateDraft({ ...draft, hint: "x".repeat(1001) }, ["t"]).field, "hint");
});

test("enumeration needs unique items, and unchanged ones keep their stored text", () => {
  const stored = { ...card, flashcardType: "items", question: "Name the colours.", answer: "red; green" };
  const draft = createDraft(stored);
  assert.deepEqual(draft.items, ["red", "green"]);
  assert.equal(validateDraft(draft, ["t"], stored).payload.answer, "red; green");
  assert.equal(validateDraft({ ...draft, items: ["red", "red"] }, ["t"], stored).field, "items");
  assert.equal(validateDraft({ ...draft, items: ["red", "a,b"] }, ["t"], stored).field, "items");
});

test("switching to enumeration drops custom choices", () => {
  const { payload } = validateDraft({ ...createDraft(custom), type: "items", items: ["a", "b"] }, ["t"], custom);
  assert.equal("customDistractors" in payload, false);
});

test("the AI prompt matches the web's text for all 16 choices", () => {
  const all = Array.from({ length: 16 }, (_, i) => structuredPrompt({ hints: !!(i & 1), explanations: !!(i & 2), exam: !!(i & 4), comprehensive: !!(i & 8) }));
  assert.equal(new Set(all).size, 16);
  // Change this only together with the web's structured-prompt.ts, then recompare.
  assert.equal(createHash("sha256").update(all.join("\u0000")).digest("hex").slice(0, 16), "60e7746bd44e6dd8");
});
