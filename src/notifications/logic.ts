// Notification rules shared with the web app (lib/notifications/contracts.ts). No native imports, so it can be tested.

export const TYPES = {
  flashcards_due: { category: "Reminders", icon: "cards" },
  study_streak: { category: "Reminders", icon: "flame" },
  badge_unlocked: { category: "Achievements", icon: "award" },
  unfinished_quiz: { category: "Reminders", icon: "book" },
  daily_study_reminder: { category: "Reminders", icon: "calendar" },
  weekly_progress: { category: "Progress", icon: "chart" },
  study_inactivity: { category: "Reminders", icon: "heart" },
  account_security: { category: "System", icon: "shield" },
  whats_new: { category: "System", icon: "sparkle" },
  quiz_milestone: { category: "Achievements", icon: "trophy" },
} as const;

export type NotificationType = keyof typeof TYPES;

export type Notification = { id: string; type: NotificationType; title: string; message: string; target: string | null; readAt: string | null; createdAt: string };
export type Page = { notifications: Notification[]; nextCursor: string | null; hasMore: boolean };

export const FILTERS = [
  { id: "all", label: "All", empty: ["No notifications yet", "Study reminders and achievements appear here."] },
  { id: "unread", label: "Unread", empty: ["You’re all caught up", "There are no unread notifications."] },
  { id: "reminders", label: "Reminders", empty: ["No reminders", "Study reminders appear here."] },
  { id: "achievements", label: "Achievements", empty: ["No achievements yet", "Badges and quiz milestones appear here."] },
  { id: "progress", label: "Progress", empty: ["No progress updates", "Your weekly summary appears here."] },
  { id: "system", label: "System", empty: ["No system updates", "Account and app updates appear here."] },
] as const;

export type Filter = (typeof FILTERS)[number]["id"];

/** Asks the server the same way the web does. "Progress" is a single type, not a group. */
export function pagePath(filter: Filter, cursor?: string | null) {
  const query = ["limit=20"];
  if (filter === "unread") query.push("unread=true");
  else if (filter === "progress") query.push("type=weekly_progress");
  else if (filter !== "all") query.push(`group=${filter}`);
  if (cursor) query.push(`cursor=${encodeURIComponent(cursor)}`);
  return `/api/notifications?${query.join("&")}`;
}

/** Rows this version of the app does not understand are left out. */
export function readPage(data: unknown): Page {
  const page = data as Partial<Page> | null;
  if (!page || !Array.isArray(page.notifications)) throw new Error("The notification response could not be read.");
  return {
    notifications: page.notifications.filter((item) => item && typeof item.id === "string" && Object.hasOwn(TYPES, item.type) && typeof item.title === "string"),
    nextCursor: typeof page.nextCursor === "string" ? page.nextCursor : null,
    hasMore: page.hasMore === true,
  };
}

export const unreadBadge = (count: number | null) => (!count || count < 1 ? "" : count > 99 ? "99+" : String(count));

export function relativeTime(value: string, now: number) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return "";
  const seconds = Math.max(0, Math.round((now - time) / 1000));
  if (seconds < 60) return "just now";
  const [amount, unit] = seconds < 3600 ? [Math.floor(seconds / 60), "minute"] : seconds < 86_400 ? [Math.floor(seconds / 3600), "hour"] : [Math.floor(seconds / 86_400), "day"];
  if (unit === "day" && amount === 1) return "yesterday";
  return `${amount} ${unit}${amount === 1 ? "" : "s"} ago`;
}

const ID = "([a-f\\d]{24})";
const match = (target: string, pattern: string) => new RegExp(`^${pattern}/?$`, "i").exec(target);

/** The app screen for a web route. `tab` routes live under the tab bar. Anything else opens nothing. */
export function targetRoute(target: string | null) {
  if (!target) return null;
  const tabs: Record<string, "/" | "/subjects" | "/review"> = { dashboard: "/", subjects: "/subjects", review: "/review" };
  let found = match(target, "/(dashboard|subjects|review)");
  if (found) return { tab: true, href: tabs[found[1]!.toLowerCase()]! } as const;
  found = match(target, "/(progress|badges|settings)");
  if (found) return { tab: false, href: `/${found[1]!.toLowerCase()}` as "/progress" | "/badges" | "/settings" } as const;
  found = match(target, `/subjects/${ID}/topics/${ID}`);
  if (found) return { tab: true, href: { pathname: "/subjects/[subjectId]/topic/[topicId]", params: { subjectId: found[1]!, topicId: found[2]! } } } as const;
  found = match(target, `/subjects/${ID}`);
  if (found) return { tab: true, href: { pathname: "/subjects/[subjectId]", params: { subjectId: found[1]! } } } as const;
  found = match(target, `/quiz/${ID}/resume`);
  if (found) return { tab: false, href: { pathname: "/quiz/[sessionId]", params: { sessionId: found[1]! } } } as const;
  return null;
}
