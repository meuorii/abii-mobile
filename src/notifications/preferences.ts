// Notification settings, the same groups and wording as the web app. No native imports, so it can be tested.
import type { NotificationType } from "./logic";

export type Preferences = Record<NotificationType, boolean> & { dailyStudyTime: string | null };

export const SETTINGS: Record<NotificationType, { label: string; description: string }> = {
  flashcards_due: { label: "Flashcards Due for Review", description: "A reminder when flashcards are ready for review." },
  study_streak: { label: "Study Streak Reminders", description: "A gentle nudge to keep your study rhythm going." },
  badge_unlocked: { label: "Badge Achievements", description: "Celebrate badges you earn along the way." },
  unfinished_quiz: { label: "Unfinished Quiz Reminders", description: "A reminder when a quiz is waiting for you." },
  daily_study_reminder: { label: "Daily Study Reminder", description: "Choose a local time for a daily study reminder." },
  weekly_progress: { label: "Weekly Progress Summary", description: "A weekly look at your learning progress." },
  study_inactivity: { label: "Study Inactivity Reminders", description: "A supportive note after a break from studying." },
  account_security: { label: "Account & Security", description: "Important updates about your account." },
  whats_new: { label: "What's New in Abii", description: "Hear about useful changes to Abii." },
  quiz_milestone: { label: "Quiz Milestones", description: "Mark meaningful quiz achievements." },
};

export const GROUPS = [
  { title: "Study Reminders", types: ["flashcards_due", "study_streak", "unfinished_quiz", "daily_study_reminder", "study_inactivity"] },
  { title: "Achievements & Updates", types: ["badge_unlocked", "quiz_milestone", "weekly_progress", "whats_new", "account_security"] },
] as const satisfies readonly { title: string; types: readonly NotificationType[] }[];

export const isStudyTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

/** Digits only, with the colon added: "730" becomes "7:30" while typing, "1930" becomes "19:30". */
export function typedTime(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length < 3 ? digits : `${digits.slice(0, -2)}:${digits.slice(-2)}`;
}

/** "7:30" is completed to "07:30" when the field is left. */
export const fullTime = (value: string) => (/^\d:\d\d$/.test(value) ? `0${value}` : value);

export function readPreferences(data: unknown): Preferences {
  const saved = (data as { preferences?: Record<string, unknown> } | null)?.preferences;
  const time = saved?.dailyStudyTime;
  if (!saved || Object.keys(SETTINGS).some((key) => typeof saved[key] !== "boolean") || !(time === null || (typeof time === "string" && isStudyTime(time)))) {
    throw new Error("Notification preferences could not be read.");
  }
  return { ...(saved as Preferences), account_security: true };
}

/** Only what changed, as the web sends it. */
export function settingsPatch(saved: Preferences, draft: Preferences) {
  const changed = (Object.keys(SETTINGS) as NotificationType[]).filter((key) => key !== "account_security" && saved[key] !== draft[key]);
  const patch: { notifications?: Partial<Record<NotificationType, boolean>>; dailyStudyTime?: string } = {};
  if (changed.length) patch.notifications = Object.fromEntries(changed.map((key) => [key, draft[key]]));
  const time = draft.dailyStudyTime;
  if (time && isStudyTime(time) && time !== saved.dailyStudyTime) patch.dailyStudyTime = time;
  return patch;
}
