// Collects animation timings. No native imports and no personal data, so it can be tested and pasted back.

/** A gap longer than this is a pause (hidden, stopped), not a slow frame. */
const PAUSE_MS = 500;
const FRAME_MS = 1000 / 60;

/** Frames a 60 fps screen would have shown inside this gap, but didn't. */
export const missedFrames = (gap: number) => (gap > FRAME_MS * 1.5 && gap < PAUSE_MS * 4 ? Math.round(gap / FRAME_MS) - 1 : 0);

type Average = { total: number; count: number; worst: number };
const average = (): Average => ({ total: 0, count: 0, worst: 0 });
const add = (to: Average, value: number) => {
  to.total += value;
  to.count += 1;
  to.worst = Math.max(to.worst, value);
};
const mean = (from: Average) => (from.count ? from.total / from.count : 0);
const ms = (from: Average) => `${mean(from).toFixed(1)}/${from.worst.toFixed(0)}ms`;

type Entry = { target: number; build: Average; parse: Average; commit: Average; gap: Average; chars: number; nodes: number };

export function createStats() {
  const entries = new Map<string, Entry>();
  const entry = (name: string) => {
    let found = entries.get(name);
    if (!found) {
      found = { target: 0, build: average(), parse: average(), commit: average(), gap: average(), chars: 0, nodes: 0 };
      entries.set(name, found);
    }
    return found;
  };
  return {
    build: (name: string, time: number) => add(entry(name).build, time),
    /** One drawn frame. `gap` is the time since the same drawing was last drawn, if it was. */
    frame(name: string, sample: { target: number; parse: number; commit: number; chars: number; nodes: number; gap?: number }) {
      const to = entry(name);
      to.target = sample.target;
      to.chars = sample.chars;
      to.nodes = sample.nodes;
      add(to.parse, sample.parse);
      add(to.commit, sample.commit);
      if (sample.gap !== undefined && sample.gap < PAUSE_MS) add(to.gap, sample.gap);
    },
    /** One line per animation: average/worst times. */
    lines: () =>
      [...entries].sort(([a], [b]) => a.localeCompare(b)).map(([name, e]) => {
        const fps = e.gap.count ? (1000 / mean(e.gap)).toFixed(1) : "-";
        return `${name} | fps ${fps}/${e.target} | build ${ms(e.build)} | parse ${ms(e.parse)} | commit ${ms(e.commit)} | ${(e.chars / 1024).toFixed(1)}KB ${e.nodes} nodes | frames ${e.parse.count}`;
      }),
    clear: () => entries.clear(),
  };
}
