// What the quiz screens need to show. Grading, mastery and scheduling stay on the server.
export type Mode = "multiple-choice" | "identification" | "true-false" | "random";
export type Kind = "multiple-choice" | "identification" | "true-false" | "enumeration-identification" | "enumeration-multiple-choice";
export type Scope = "all" | "subject" | "topic";
export type Filter = "all" | "due";

export type Question = {
  index: number;
  type: Kind;
  round: number;
  cardIndex: number;
  prompt: string;
  hint: string | null;
  hasHint?: boolean;
  explanation?: string;
  options?: string[];
  statement?: string;
  itemCount?: number;
};
export type Result = {
  correct: boolean;
  correctAnswer: string;
  explanation: string;
  gradedExplanation?: string;
  selectedIndex?: number;
  correctIndex?: number;
  userAnswer?: string;
  selectedTruth?: boolean;
  userAnswers?: string[];
  correctItems?: string[];
};

type Asked = { index: number; type: Kind; round: number; options?: string[]; itemCount?: number };

export function answerPayload(q: Asked, choice: number | boolean | null, text: string, items: string[]) {
  if (q.type === "true-false") return typeof choice === "boolean" ? { truth: choice } : null;
  if (q.type === "identification") return text.trim() ? { answer: text } : null;
  if (q.type === "enumeration-identification") {
    const answers = items.slice(0, q.itemCount ?? 0).map((item) => item.trim()).filter(Boolean);
    return answers.length ? { answers } : null;
  }
  return typeof choice === "number" && choice >= 0 && choice < (q.options?.length ?? 0) ? { selectedIndex: choice } : null;
}

export function firstUnanswered(questions: readonly { index: number }[], results: Record<number, unknown>) {
  const found = questions.findIndex((question) => !results[question.index]);
  return found < 0 ? Math.max(questions.length - 1, 0) : found;
}

export function roundProgress(questions: readonly Asked[], results: Record<number, unknown>, current: Asked) {
  const round = questions.filter((question) => question.round === current.round);
  return {
    position: round.findIndex((question) => question.index === current.index) + 1,
    total: round.length,
    answered: round.filter((question) => results[question.index]).length,
    round: current.round,
  };
}

export const autoDelay = (correct: boolean, seconds: number) => (correct ? seconds : seconds * 2);

export const SECONDS = [2, 3, 5] as const;
export type Prefs = { autoSubmit: boolean; autoNext: boolean; seconds: number };

export function readPrefs(saved: string | null): Prefs {
  const prefs: Prefs = { autoSubmit: true, autoNext: false, seconds: 3 };
  try {
    const value = JSON.parse(saved ?? "null") as Partial<Prefs> | null;
    if (typeof value?.autoSubmit === "boolean") prefs.autoSubmit = value.autoSubmit;
    if (typeof value?.autoNext === "boolean") prefs.autoNext = value.autoNext;
    if (SECONDS.some((seconds) => seconds === value?.seconds)) prefs.seconds = value!.seconds!;
  } catch {
    // Unreadable: keep the defaults.
  }
  return prefs;
}

type Counts = Partial<Record<Mode, number>>;
type Eligible = { eligible: Counts; dueEligible?: Counts };
type Setup = { allEligible: Counts; allDueEligible: Counts; subjects: (Eligible & { id: string; topics: (Eligible & { id: string })[] })[] };

/** null while the scope is not fully chosen. */
export function availableCount(setup: Setup, pick: { scope: Scope; filter: Filter; mode: Mode; subjectId: string; topicId: string }) {
  if (pick.scope === "all") return (pick.filter === "due" ? setup.allDueEligible : setup.allEligible)[pick.mode] ?? 0;
  const subject = setup.subjects.find((item) => item.id === pick.subjectId);
  const material = pick.scope === "subject" ? subject : subject?.topics.find((item) => item.id === pick.topicId);
  if (!material) return null;
  return (pick.filter === "due" ? material.dueEligible : material.eligible)?.[pick.mode] ?? 0;
}

type Graded = { correct: boolean; correctAnswer?: string; selectedTruth?: boolean; explanation?: string; correctIndex?: number; selectedIndex?: number; userAnswer?: string; userAnswers?: string[]; correctItems?: string[] };

/** Which of True or False was chosen, and which one was right. */
export function truthJudgment(result: Graded, chosen: boolean | null) {
  if (typeof result.selectedTruth === "boolean") return { submitted: result.selectedTruth, expected: result.correct ? result.selectedTruth : !result.selectedTruth };
  const saved = /^That statement is (true|false)\b/i.exec(result.explanation ?? "")?.[1];
  if (saved) {
    const expected = saved.toLowerCase() === "true";
    return { submitted: result.correct ? expected : !expected, expected };
  }
  return { submitted: chosen, expected: chosen === null ? null : result.correct ? chosen : !chosen };
}

const oneLine = (value: string) => value.split(/\r?\n/).join(", ");

export function feedback(question: Asked, result: Graded, chosenTruth: boolean | null) {
  const typed = result.userAnswers?.length ? result.userAnswers.join(", ") : result.userAnswer;
  let note = !result.correct && typed ? `Your answer: ${typed}` : "";
  let answer = result.correctAnswer ?? "";
  if (question.type === "true-false") {
    const { submitted, expected } = truthJudgment(result, chosenTruth);
    if (expected !== null) note = `Your judgment: ${submitted ? "True" : "False"}. Correct judgment: ${expected ? "True" : "False"}.`;
  } else if (question.type === "enumeration-identification" && result.correctItems?.length) {
    answer = result.correctItems.join(", ");
  } else {
    answer = question.options?.[result.correctIndex ?? -1] ?? answer;
  }
  return { answer: oneLine(answer), note };
}

export function reviewAnswers(question: Asked, result: Graded) {
  const option = question.options?.[result.selectedIndex ?? -1];
  let submitted = "Answer not available";
  if (result.userAnswers?.length) submitted = result.userAnswers.map((item) => item || "No answer").join(", ");
  else if (result.userAnswer !== undefined) submitted = result.userAnswer;
  else if (option !== undefined) submitted = oneLine(option);
  else if (result.selectedTruth !== undefined) submitted = result.selectedTruth ? "True" : "False";
  const correct = result.correctItems?.length ? result.correctItems.join(", ") : oneLine(result.correctAnswer ?? "");
  return { submitted, correct };
}

export function restartInput(session: { type: Mode; scope?: Scope; subjectId: string | null; topicId?: string | null; reviewFilter?: Filter }) {
  const scope = session.scope ?? (session.topicId ? "topic" : session.subjectId ? "subject" : "all");
  return {
    scope,
    type: session.type,
    reviewFilter: session.reviewFilter === "due" ? "due" : "all",
    ...(scope !== "all" && session.subjectId ? { subjectId: session.subjectId } : {}),
    ...(scope === "topic" && session.topicId ? { topicId: session.topicId } : {}),
  };
}
