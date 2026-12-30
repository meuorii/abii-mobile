import type { Filter, Mode, Question, Result, Scope } from "./logic";

export type Summary = { total: number; answered: number; correct: number; incorrect: number; accuracy: number; cards: number; mastered: number; firstTryCorrect: number; rounds: number };
export type Session = {
  id: string;
  subjectId: string | null;
  subjectName: string;
  topicId?: string | null;
  topicName?: string | null;
  scope?: Scope;
  reviewFilter?: Filter;
  type: Mode;
  status: "active" | "completed";
  questions: Question[];
  results: Record<number, Result>;
  mastery: Record<number, number>;
  masteryTarget: number;
  summary: Summary | null;
};

export const MODE_LABELS: Record<Mode, string> = {
  "multiple-choice": "Multiple Choice",
  identification: "Identification",
  "true-false": "True or False",
  random: "Mixed / Random",
};

export const KIND_LABELS = {
  ...MODE_LABELS,
  "enumeration-identification": "Enumeration",
  "enumeration-multiple-choice": "Enumeration",
} as const;
