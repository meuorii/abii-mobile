export const nameProblem = (name: string) => (name.trim() && name.trim().length <= 80 ? "" : "Enter a name between 1 and 80 characters.");

export function passwordProblem(current: string, next: string, confirm: string) {
  if (!current || next.length < 8 || next.length > 128) return "Enter your current password and a new password of at least 8 characters.";
  return next === confirm ? "" : "The new passwords do not match.";
}

export const validTarget = (value: string) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function memberSince(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function searchTimezones(zones: string[], query: string) {
  const term = query.trim().toLowerCase();
  return term ? zones.filter((id) => `${id} ${id.replaceAll("_", " ")}`.toLowerCase().includes(term)) : zones;
}

export type Status = "all" | "unlocked" | "locked";
type Countable = { unlocked: boolean; rarity: string };

export function badgeSummary(badges: readonly Countable[]) {
  const earned = badges.filter((badge) => badge.unlocked).length;
  const rarities = ["common", "uncommon", "rare", "legendary"].flatMap((rarity) => {
    const group = badges.filter((badge) => badge.rarity === rarity);
    return group.length ? [[rarity, group.filter((badge) => badge.unlocked).length, group.length] as [string, number, number]] : [];
  });
  return { earned, total: badges.length, percent: badges.length ? Math.round((earned / badges.length) * 100) : 0, rarities };
}

export function filterBadges<T extends Countable>(badges: readonly T[], status: Status, rarity: string) {
  return badges.filter((badge) => (status === "all" || badge.unlocked === (status === "unlocked")) && (rarity === "all" || badge.rarity === rarity));
}

const SIGNATURES = [["/9j/", "image/jpeg"], ["iVBOR", "image/png"], ["UklGR", "image/webp"]] as const;
const MAX_PHOTO_BYTES = 1024 * 1024;

/** The same limits as the web upload route: JPG, PNG or WebP, 1 MB at most. */
export function photoUpload(base64: string | null | undefined): { image?: string; error?: string } {
  const type = SIGNATURES.find(([start]) => base64?.startsWith(start))?.[1];
  if (!base64 || !type) return { error: "Choose a JPG, PNG, or WebP image." };
  const bytes = Math.floor((base64.length * 3) / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (bytes > MAX_PHOTO_BYTES) return { error: "That photo is still over 1 MB after cropping. Zoom in more, or choose a smaller photo." };
  return { image: `data:${type};base64,${base64}` };
}
