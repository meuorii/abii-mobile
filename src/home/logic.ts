export const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

export function todayReview({ totalCards, dueCount }: { totalCards: number; dueCount: number }) {
  if (dueCount > 0) return { state: "due" as const, unit: `${dueCount === 1 ? "card" : "cards"} due for review` };
  if (totalCards > 0) return { state: "caught-up" as const, unit: "cards due for review" };
  return { state: "empty" as const, unit: "flashcards" };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const monthName = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;

export function shiftMonth(month: string, offset: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year!, index! - 1 + offset, 1)).toISOString().slice(0, 7);
}

export const heatLevel = (count: number) => (count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : count === 1 ? 1 : 0);

export const CELL_GAP = 3;
const MIN_CELL = 14;
const MAX_CELL = 24;
const VISIBLE_MONTHS = 6;

const DAY_MS = 86_400_000;
const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const weeksBetween = (start: string, end: string) => Math.ceil(((Date.parse(end) - Date.parse(start)) / DAY_MS + weekdayOf(start)) / 7);

/** The web heatmap's layout: weeks as columns, ending at the chosen month. `end` is exclusive. */
export function fitCalendar(data: { month: string; start: string; end: string }, width: number) {
  let start = `${data.month}-01`;
  let weeks = weeksBetween(start, data.end);
  const capacity = Math.floor((width + CELL_GAP) / (MIN_CELL + CELL_GAP));
  for (let offset = 1; offset < VISIBLE_MONTHS; offset++) {
    const earlier = `${shiftMonth(data.month, -offset)}-01`;
    if (earlier < data.start || weeksBetween(earlier, data.end) > capacity) break;
    start = earlier;
    weeks = weeksBetween(earlier, data.end);
  }
  const cell = Math.max(1, Math.min(MAX_CELL, (width - (weeks - 1) * CELL_GAP) / weeks));
  const days: { date: string; week: number; weekday: number }[] = [];
  for (let time = Date.parse(start), slot = weekdayOf(start); time < Date.parse(data.end); time += DAY_MS, slot++) {
    days.push({ date: new Date(time).toISOString().slice(0, 10), week: Math.floor(slot / 7), weekday: slot % 7 });
  }
  return { days, weeks, cell, pitch: cell + CELL_GAP };
}
