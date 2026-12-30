// The rules for when and how often a drawing moves. No native imports, so they can be tested.

/** The pose to draw at `seconds` in a loop. Every pass gives exactly the same times, so frames can be reused. */
export function loopTime(seconds: number, duration: number, fps: number) {
  const frames = Math.round(duration * fps);
  return ((Math.round((seconds / duration) * frames) % frames) * duration) / frames;
}

/** A clock's played time after `gap` ms. While held it stays where it is, so nothing jumps afterwards. */
export const advance = (played: number, gap: number, held: boolean) => (held ? played : played + gap / 1000);

/** "Keep still for a moment": it always ends by itself, so nothing can stay frozen. */
export function createHold() {
  let until = 0;
  return {
    hold(now: number, ms: number) { until = Math.max(until, now + ms); },
    release() { until = 0; },
    isHeld: (now: number) => now < until,
  };
}

export const RATES = [30, 24, 20] as const;

/** Lowers the frame rate while the JS thread keeps missing frames. Slow to raise it again, so it does not flip. */
export function createGovernor() {
  let level = 0;
  let last: number | null = null;
  let time = 0;
  let frames = 0;
  let missed = 0;
  let bad = 0;
  let good = 0;
  const restart = () => { time = 0; frames = 0; missed = 0; };
  return {
    /** Call once per JS frame. Several clocks may report the same frame. */
    sample(now: number) {
      if (last === null) { last = now; return; }
      const gap = now - last;
      if (gap < 4) return;
      last = now;
      // A pause is not a slow frame.
      if (gap > 500) return restart();
      time += gap;
      frames += 1;
      if (gap > 25) missed += Math.round(gap / (1000 / 60)) - 1;
      if (time < 1000) return;
      const share = missed / (frames + missed);
      restart();
      bad = share > 0.2 ? bad + 1 : 0;
      good = share < 0.05 ? good + 1 : 0;
      if (bad >= 2 && level < RATES.length - 1) { level += 1; bad = 0; }
      if (good >= 8 && level > 0) { level -= 1; good = 0; }
    },
    rate: (wanted: number) => Math.min(wanted, RATES[level]!),
  };
}

/** Parsed frames by their SVG text. The limit counts characters of that text. */
export function createFrameCache<T>(maxChars: number, staleMs = 10_000) {
  const entries = new Map<string, { value: T; used: number }>();
  let chars = 0;
  return {
    get(xml: string, now: number) {
      const found = entries.get(xml);
      if (!found) return undefined;
      found.used = now;
      // Keeps the least recently used entry first.
      entries.delete(xml);
      entries.set(xml, found);
      return found.value;
    },
    /** When full, only room left by frames nobody has drawn for a while is taken. A loop that does not fit would otherwise push out every frame before it is used. */
    set(xml: string, value: T, now: number) {
      for (const [key, entry] of entries) {
        if (chars + xml.length <= maxChars || now - entry.used < staleMs) break;
        entries.delete(key);
        chars -= key.length;
      }
      if (entries.has(xml) || chars + xml.length > maxChars) return;
      entries.set(xml, { value, used: now });
      chars += xml.length;
    },
    size: () => chars,
  };
}

/** Lets only `max` drawings move at once. The rest wait in line. */
export function createSlots(max: number) {
  const held = new Map<object, number>();
  const waiting = new Set<object>();
  const listeners = new Set<() => void>();
  const fill = () => {
    for (const owner of waiting) {
      if (held.size >= max) break;
      const taken = new Set(held.values());
      let slot = 0;
      while (taken.has(slot)) slot += 1;
      held.set(owner, slot);
      waiting.delete(owner);
    }
    listeners.forEach((listener) => listener());
  };
  return {
    request(owner: object) { if (!held.has(owner)) waiting.add(owner); fill(); },
    release(owner: object) { waiting.delete(owner); held.delete(owner); fill(); },
    /** The place in line that was given, or -1. */
    slotOf: (owner: object) => held.get(owner) ?? -1,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

/** How many sheets are open, so drawings underneath can stop. */
export function createCover() {
  let open = 0;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  return {
    add() {
      open += 1;
      tell();
      return () => { open -= 1; tell(); };
    },
    count: () => open,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

function sameValue(a: unknown, b: unknown) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => Object.is(left[key], right[key]));
}

/** Props are the same when every value is, looking one level into objects such as `style`. */
export function sameProps(a: object, b: object) {
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => sameValue(left[key], right[key]));
}
