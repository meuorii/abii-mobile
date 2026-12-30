import assert from "node:assert/strict";
import { test } from "node:test";
import { answerPayload, autoDelay, availableCount, feedback, firstUnanswered, readPrefs, restartInput, roundProgress, truthJudgment, reviewAnswers } from "../src/quiz/logic.ts";

const q = (type, extra = {}) => ({ index: 0, type, round: 1, prompt: "Q", options: ["a", "b"], ...extra });

test("an answer is only sent when the question has a usable one", () => {
  assert.deepEqual(answerPayload(q("multiple-choice"), 1, "", []), { selectedIndex: 1 });
  assert.equal(answerPayload(q("multiple-choice"), null, "", []), null);
  assert.equal(answerPayload(q("multiple-choice"), 5, "", []), null);
  assert.deepEqual(answerPayload(q("true-false"), false, "", []), { truth: false });
  assert.equal(answerPayload(q("identification"), null, "   ", []), null);
  assert.deepEqual(answerPayload(q("identification"), null, "ATP", []), { answer: "ATP" });
  assert.deepEqual(answerPayload(q("enumeration-identification", { itemCount: 2 }), null, "", ["x", " ", "extra"]), { answers: ["x"] });
});

test("progress counts only the current round", () => {
  const questions = [q("identification", { index: 0 }), q("identification", { index: 1 }), q("identification", { index: 2, round: 2 }), q("identification", { index: 3, round: 2 })];
  const results = { 0: { correct: false }, 1: { correct: true }, 2: { correct: true } };
  assert.equal(firstUnanswered(questions, results), 3);
  assert.deepEqual(roundProgress(questions, results, questions[2]), { position: 1, total: 2, answered: 1, round: 2 });
  assert.equal(firstUnanswered(questions.slice(0, 2), results), 1);
});

test("a wrong answer stays twice as long before auto next", () => {
  assert.equal(autoDelay(true, 3), 3);
  assert.equal(autoDelay(false, 3), 6);
});

test("saved preferences fall back to the web defaults", () => {
  assert.deepEqual(readPrefs(null), { autoSubmit: true, autoNext: false, seconds: 3 });
  assert.deepEqual(readPrefs('{"autoSubmit":false,"autoNext":true,"seconds":5}'), { autoSubmit: false, autoNext: true, seconds: 5 });
  assert.deepEqual(readPrefs('{"seconds":9}'), { autoSubmit: true, autoNext: false, seconds: 3 });
  assert.deepEqual(readPrefs("not json"), { autoSubmit: true, autoNext: false, seconds: 3 });
});

test("eligible count follows the chosen scope, filter and mode, as the server sent it", () => {
  const counts = (n) => ({ identification: n });
  const setup = { allEligible: counts(9), allDueEligible: counts(4), subjects: [{ id: "s", eligible: counts(5), dueEligible: counts(2), topics: [{ id: "t", eligible: counts(1), dueEligible: counts(0) }] }] };
  const pick = (scope, filter, subjectId = "s", topicId = "t") => availableCount(setup, { scope, filter, mode: "identification", subjectId, topicId });
  assert.equal(pick("all", "all"), 9);
  assert.equal(pick("all", "due"), 4);
  assert.equal(pick("subject", "all"), 5);
  assert.equal(pick("topic", "due"), 0);
  assert.equal(pick("subject", "all", ""), null);
  assert.equal(pick("topic", "all", "s", ""), null);
});

test("feedback shows the right answer and what was typed when wrong", () => {
  assert.deepEqual(feedback(q("multiple-choice"), { correct: false, correctIndex: 1, correctAnswer: "b" }, null), { answer: "b", note: "" });
  assert.deepEqual(feedback(q("identification"), { correct: false, correctAnswer: "ATP", userAnswer: "DNA" }, null), { answer: "ATP", note: "Your answer: DNA" });
  assert.equal(feedback(q("true-false"), { correct: true, correctAnswer: "ATP", selectedTruth: false }, false).note, "Your judgment: False. Correct judgment: False.");
  assert.equal(feedback(q("enumeration-identification"), { correct: true, correctAnswer: "x", correctItems: ["x", "y"] }, null).answer, "x, y");
});

test("true or false works out which button was right", () => {
  assert.deepEqual(truthJudgment({ correct: false, selectedTruth: true }, null), { submitted: true, expected: false });
  assert.deepEqual(truthJudgment({ correct: true }, false), { submitted: false, expected: false });
});

test("results list the submitted and correct answers", () => {
  assert.deepEqual(reviewAnswers(q("multiple-choice"), { correct: false, selectedIndex: 0, correctIndex: 1, correctAnswer: "b" }), { submitted: "a", correct: "b" });
  assert.deepEqual(reviewAnswers(q("enumeration-identification"), { correct: false, correctAnswer: "x", correctItems: ["x", "y"], userAnswers: ["x", ""] }), { submitted: "x, No answer", correct: "x, y" });
});

test("review again repeats the same scope, mode and filter", () => {
  assert.deepEqual(restartInput({ type: "random", scope: "topic", subjectId: "s", topicId: "t", reviewFilter: "due" }), { scope: "topic", type: "random", reviewFilter: "due", subjectId: "s", topicId: "t" });
  assert.deepEqual(restartInput({ type: "random", scope: "all", subjectId: null }), { scope: "all", type: "random", reviewFilter: "all" });
});
