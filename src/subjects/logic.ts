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
