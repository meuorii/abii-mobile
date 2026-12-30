/** Server replies kept in memory only, so a screen seen before opens at once and then refreshes. */
const values = new Map<string, unknown>();
const running = new Map<string, Promise<unknown>>();
let generation = 0;

export const cached = <T>(path: string) => values.get(path) as T | undefined;

export function clearCache() {
  generation += 1;
  values.clear();
  running.clear();
}

/** Reads a path once even when several screens ask together. `fresh` starts over, for after a save. */
export function load<T>(path: string, read: () => Promise<T>, fresh = false): Promise<T> {
  const current = running.get(path);
  if (current && !fresh) return current as Promise<T>;
  const started = generation;
  const next: Promise<T> = read()
    .then((value) => {
      // A newer request for this path owns the cache.
      if (started === generation && running.get(path) === next) values.set(path, value);
      return value;
    })
    .finally(() => {
      if (running.get(path) === next) running.delete(path);
    });
  running.set(path, next);
  return next;
}
