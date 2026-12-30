// Small rules for the library screens. The server still validates everything.
export type CardType = "standard" | "items";

export function matches(name: string, query: string) {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

const SEPARATORS = /[\n\r;,]+/;
const lines = (text: string, pattern: RegExp) => text.split(pattern).map((line) => line.trim()).filter(Boolean);

/** A stored enumeration answer, shown one item per line. */
export function enumerationText(answer: string) {
  return lines(answer, SEPARATORS).join("\n");
}

export type CardDraft = { type: CardType; question: string; answer: string; hint: string; explanation: string; topicId: string };
export type StoredCard = { flashcardType: CardType; answer: string; choiceMode?: string; supportedReviewTypes?: string[] };

export function cardPayload(draft: CardDraft, original?: StoredCard) {
  const fail = (field: "topic" | "question" | "answer", error: string) => ({ field, error, payload: undefined });
  if (!draft.topicId) return fail("topic", "Choose a topic for this flashcard.");
  const question = draft.question.trim();
  if (!question) return fail("question", "Enter a question.");
  let answer = draft.answer.trim();
  if (draft.type === "items") {
    const items = lines(answer, /[\n\r]+/);
    const unique = new Set(items.map((item) => item.toLowerCase()));
    if (items.length < 2 || items.length > 10 || unique.size !== items.length || items.some((item) => /[,;]/.test(item))) {
      return fail("answer", "Write 2 to 10 different answers, one per line, without commas or semicolons.");
    }
    answer = items.join("\n");
    if (original?.flashcardType === "items" && enumerationText(original.answer) === answer) answer = original.answer;
  } else if (!answer) return fail("answer", "Enter an answer.");
  // Enumeration cards cannot keep custom choices or chosen review types.
  const reset = draft.type === "items" && (original?.choiceMode !== undefined || original?.supportedReviewTypes !== undefined)
    ? { choiceMode: "automatic", customDistractors: [] as string[], supportedReviewTypes: undefined }
    : {};
  return {
    field: undefined,
    error: undefined,
    payload: { topicId: draft.topicId, flashcardType: draft.type, question, answer, hint: draft.hint.trim(), explanation: draft.explanation.trim(), ...reset },
  };
}

type Reviewable = { id: string; duplicate?: "exact" | "potential" | null; supportIssue?: unknown };

/** Same starting selection as the web review step. */
export function choosable(cards: readonly Reviewable[]) {
  const usable = cards.filter((card) => !card.supportIssue && card.duplicate !== "exact");
  return { allowed: usable.map((card) => card.id), selected: usable.filter((card) => card.duplicate !== "potential").map((card) => card.id) };
}

const SAVED = ["id", "question", "answer", "flashcardType", "hint", "explanation", "explanationMode", "choiceMode", "customDistractors", "supportedReviewTypes"];

export function saveCards(cards: readonly object[], selected: readonly string[]) {
  return cards
    .filter((card) => selected.includes((card as { id: string }).id))
    .map((card) => Object.fromEntries(Object.entries(card).filter(([key]) => SAVED.includes(key))));
}

/** Names an import job. Not used for security: the server ties it to the signed-in user. */
export function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (letter) => {
    const value = Math.floor(Math.random() * 16);
    return (letter === "x" ? value : (value & 3) | 8).toString(16);
  });
}

export const PAGE_SIZE = 20;

/** How many cards are on screen. A different search starts again at the first page. */
export type Page = { query: string; count: number };
export const pageCount = (page: Page, query: string) => (page.query === query ? page.count : PAGE_SIZE);
export const nextPage = (page: Page, query: string, total: number): Page => ({ query, count: Math.min(Math.max(total, PAGE_SIZE), pageCount(page, query) + PAGE_SIZE) });

type InFolder = { subjectFolderId: string | null };

/** Subjects under their folder, in the folders' order. Ones without a known folder come last. */
export function groupByFolder<S extends InFolder>(subjects: readonly S[], folders: readonly { id: string; name: string }[]) {
  const known = new Set(folders.map((folder) => folder.id));
  return [...folders, { id: "", name: "No folder" }]
    .map((folder) => ({ id: folder.id, name: folder.name, subjects: subjects.filter((subject) => (folder.id ? subject.subjectFolderId === folder.id : !subject.subjectFolderId || !known.has(subject.subjectFolderId))) }))
    .filter((group) => group.subjects.length);
}
