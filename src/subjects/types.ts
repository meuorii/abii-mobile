import type { ChoiceConfig } from "../web/flashcard-choices.ts";
import type { ExplanationMode } from "../web/learning-support.ts";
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
  explanationMode?: ExplanationMode;
  choiceMode?: ChoiceConfig["choiceMode"];
  customDistractors?: string[];
  supportedReviewTypes?: ChoiceConfig["supportedReviewTypes"];
};
export type DraftCard = ChoiceConfig & {
  id: string;
  hint?: string;
  explanation?: string;
  explanationMode?: ExplanationMode;
  question: string;
  answer: string;
  flashcardType: CardType;
  duplicate: "exact" | "potential" | null;
  supportIssue?: { error: string };
};
export type Review = { cards: DraftCard[]; duplicates: number; skipped: number };
