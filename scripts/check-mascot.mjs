// The mascot art is copied from the web project. This fails when the copies drift.
import { readFileSync } from "node:fs";

let changed = 0;
for (const name of ["abii-art.ts", "abii-frames.ts", "abii-props.ts"]) {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  if (read(`../src/mascot/${name}`) !== read(`../../abii/components/abii/${name}`)) {
    console.error(`${name} differs from the web project. Copy it again.`);
    changed += 1;
  }
}
process.exit(changed ? 1 : 0);
