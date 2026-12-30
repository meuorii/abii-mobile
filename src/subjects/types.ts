import type { CardType } from "./logic";

export type Folder = { id: string; name: string; updatedAt: string; subjectCount: number };
export type Subject = { id: string; name: string; subjectFolderId: string | null; topicCount: number; flashcardCount: number };
export type Topic = { id: string; name: string; updatedAt: string; flashcardCount: number };
export type Flashcard = {
  id: string;
  topicId: string | null;
  topicName: string | null;
  flashcardType: CardType;
  question: string;
  answer: string;
  hint: string;
  explanation: string;
  choiceMode?: string;
  supportedReviewTypes?: string[];
};
export type DraftCard = {
  id: string;
  question: string;
  answer: string;
  flashcardType: CardType;
  duplicate: "exact" | "potential" | null;
  supportIssue?: { error: string };
};
export type Review = { cards: DraftCard[]; duplicates: number; skipped: number };
