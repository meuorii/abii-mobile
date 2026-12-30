// Head-only Abii for the splash: wink, smile, peek and head tilt. 4.8 second loop.
import * as a from "./abii-art";

export const SPLASH_LOOP = 4.8;
/** The pose shown when the person asked for reduced motion. */
export const SPLASH_STILL = 2.4;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const v = clamp(x);
  return v * v * (3 - 2 * v);
};
const hold = (t: number, from: number, to: number, fade: number) => smooth((t - from) / fade) * (1 - smooth((t - to + fade) / fade));

const [happyL = "", happyR = ""] = a.happyEyes.split(/(?=<path)/).filter(Boolean);

export function splashFrame(seconds: number) {
  const t = seconds % SPLASH_LOOP;
  const tiltRight = hold(t, 0.3, 1.4, 0.3);
  const tiltLeft = hold(t, 3.4, 4.4, 0.35);
  const joy = hold(t, 1.7, 3.2, 0.25);
  const turn = 10 * tiltRight - 9 * tiltLeft + 3 * joy * Math.sin((Math.PI * 2 * (t - 1.7)) / 0.75);
  const bob = -26 * joy * Math.abs(Math.sin((Math.PI * (t - 1.7)) / 0.75)) + 6 * Math.sin((Math.PI * 2 * t) / 2.4);
  const wink = t >= 0.5 && t < 1.25;
  const smile = t >= 1.85 && t < 3.05;
  const peek = t >= 3.55 && t < 4.3;
  const blinkPhase = (t - 4.5) / 0.16;
  const blink = blinkPhase < 0 || blinkPhase > 1 ? 0 : Math.sin(Math.PI * blinkPhase);
  const open = Math.max(0.08, 1 - blink);
  const openEyes = `<g transform="translate(0 ${(343 * (1 - open)).toFixed(1)}) scale(1 ${open.toFixed(3)})">${a.eyeL}${a.eyeR}</g>`;
  const eyes = smile ? a.happyEyes : wink ? `${a.eyeL}${happyR || happyL}` : openEyes;
  const mouth = smile ? (t < 1.93 || t >= 2.97 ? a.smallMouth : a.bigMouth) : wink ? a.gentleMouth : peek ? a.smallMouth : a.closedMouth;
  const blush = Math.max(joy, 0.8 * tiltRight);
  const cheeks = [420, 840].map((x) => `<ellipse cx="${x}" cy="447" rx="72" ry="52" fill="url(#abii-blush)"/>`).join("");
  const ears = 5 * joy * Math.sin((Math.PI * 2 * t) / 0.4) + 3 * tiltLeft;
  const head =
    `<g transform="rotate(${(-ears).toFixed(2)} 395 300)">${a.earL}</g><g transform="rotate(${ears.toFixed(2)} 865 300)">${a.earR}</g>` +
    `${a.headBase}<g opacity="${blush.toFixed(2)}">${cheeks}</g>${eyes}${a.nose}${mouth}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="260 20 740 640"><defs>${a.defs}</defs>` +
    `<g transform="translate(0 ${bob.toFixed(1)}) rotate(${turn.toFixed(2)} 630 520)">${head}</g></svg>`
  );
}
