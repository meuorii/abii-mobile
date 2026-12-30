import { createStats } from "./stats";

/** On only when the server is started with EXPO_PUBLIC_PERF=1. The value is fixed into the bundle. */
export const PERF = process.env.EXPO_PUBLIC_PERF === "1";

export const stats = createStats();

/** How many animation clocks are ticking right now. */
export const running = { count: 0 };

/** The time now, or 0 when the readout is off. */
export const clock = () => (PERF ? performance.now() : 0);

/** Times building a drawing's SVG text. Does nothing extra when the readout is off. */
export function timed(name: string, build: () => string) {
  if (!PERF) return build();
  const start = performance.now();
  const xml = build();
  stats.build(name, performance.now() - start);
  return xml;
}
