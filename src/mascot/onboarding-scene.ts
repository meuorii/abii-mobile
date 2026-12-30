// The three onboarding scenes from the approved mockups. Each is its own 6 second story that ends
// where it starts. Built from the official art; only the sleeping eyes and the wink are new.
import * as art from "./abii-art";
import { card } from "./abii-props";

export type OnboardingScene = "create" | "review" | "grow";

export const ONBOARDING_LOOP = 6;
/** Shown when the person asked for reduced motion: awake and doing the thing the page is about. */
export const ONBOARDING_STILL: Record<OnboardingScene, number> = { create: 4.4, review: 4, grow: 4.8 };
/** Extra background on each side, so it can move slower than the page without showing an edge. */
export const OVERSCAN = 130;

const { PI, sin, cos, abs, max, min } = Math;
const TAU = 2 * PI;

// ---- Abii, the same way abii-frames puts it together ----

const move = (content: string, transform: string) => `<g transform="${transform}">${content}</g>`;
const rotate = (content: string, angle: number, x: number, y: number) => move(content, `rotate(${angle.toFixed(2)} ${x} ${y})`);

function ramp(t: number, from: number, to: number) {
  const x = min(1, max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

const blinkAt = (t: number, start: number, length = 0.16) => max(0, 1 - abs(t - start - length / 2) / (length / 2));

/** Crouch, fly, land. Returns [vertical offset, squash]. */
function jump(t: number, start: number, height: number): [number, number] {
  const x = t - start;
  if (x < 0 || x > 0.95) return [0, 0];
  if (x < 0.18) return [0, 0.09 * sin((PI * x) / 0.18)];
  if (x < 0.68) {
    const p = (x - 0.18) / 0.5;
    return [-height * 4 * p * (1 - p), -0.05 * sin(PI * p)];
  }
  return [0, 0.1 * sin((PI * (x - 0.68)) / 0.27)];
}

const ohFace =
  `<path d="M630,406 L630,444" fill="none" stroke="#262223" stroke-width="12" stroke-linecap="round"/>` +
  `<ellipse cx="630" cy="472" rx="24" ry="30" fill="url(#abii-mouth-in)" stroke="#262223" stroke-width="11"/>` +
  `<path d="M478,286 Q506,266 536,278 M724,278 Q754,266 782,286" fill="none" stroke="#262223" stroke-width="10" stroke-linecap="round"/>`;

const MOUTHS = { closed: art.closedMouth, gentle: art.gentleMouth, big: art.bigMouth, oh: ohFace };

type Pose = {
  back?: string;
  front?: string;
  dy?: number;
  squash?: number;
  head?: number;
  headDrop?: number;
  breath?: number;
  mouth: keyof typeof MOUTHS;
  eyeArt: string;
  blush: number;
  ears?: number;
  tail?: number;
};

const rosyCheeks = (strength: number) =>
  `<g opacity="${strength.toFixed(2)}">` +
  [420, 840].map((x) => `<ellipse cx="${x}" cy="447" rx="72" ry="52" fill="url(#abii-blush)"/>`).join("") +
  "</g>";

function compose({ back = "", front = "", dy = 0, squash = 0, head = 0, headDrop = 0, breath = 0, mouth, eyeArt, blush, ears = 0, tail = 0 }: Pose) {
  const face = eyeArt + art.nose + MOUTHS[mouth];
  const headArt = move(
    rotate(rotate(art.earL, -ears, 395, 300) + rotate(art.earR, ears, 865, 300) + art.headBase + rosyCheeks(blush) + face, head, 630, 575),
    `translate(0 ${(headDrop - breath * 6).toFixed(1)})`,
  );
  const body = move(art.body, `translate(626 1000) scale(${(1 + breath * 0.008).toFixed(4)} ${(1 + breath * 0.014).toFixed(4)}) translate(-626 -1000)`);
  const otter = move(
    rotate(art.tail, tail, 858, 960) + back + art.legs + body + front + headArt,
    `translate(0 ${dy.toFixed(1)}) translate(630 1155) scale(${(1 + squash).toFixed(4)} ${(1 - squash).toFixed(4)}) translate(-630 -1155)`,
  );
  const floor = move(art.floor, `translate(630 1165) scale(${(1 + dy / 600).toFixed(3)}) translate(-630 -1165)`);
  return floor + otter;
}

const restingPaws = (breath: number) => move(art.restArmL + art.restArmR, `translate(0 ${(-breath * 7).toFixed(1)})`);
/** Resting paws swung in from the shoulders. 0 rests on the tummy. */
const clappingPaws = (angle: number) => rotate(art.restArmL, -angle, 455, 615) + rotate(art.restArmR, angle, 797, 615);

// ---- The three stories ----

const openEyes = (dx: number, dy: number, blink = 0) => {
  const k = max(0.08, 1 - blink);
  return move(art.eyeL + art.eyeR, `translate(${dx.toFixed(1)} ${(dy + 343 * (1 - k)).toFixed(1)}) scale(1 ${k.toFixed(3)})`);
};
const sleepEyes = `<path d="M480,340 Q507,368 534,340 M726,340 Q753,368 780,340" fill="none" stroke="#262223" stroke-width="12" stroke-linecap="round"/>`;
const winkEyes = art.eyeL + `<path d="M726,354 Q753,314 780,354" fill="none" stroke="#262223" stroke-width="12" stroke-linecap="round"/>`;
const faded = (content: string, o: number) => (o <= 0.01 ? "" : `<g opacity="${min(1, o).toFixed(2)}">${content}</g>`);

/** Watches three cards drop onto the desk, nods at each, then claps. */
function onboardCreate(t: number) {
  const breath = (1 - cos((TAU * t) / 3)) / 2;
  let dx = 0, dy = 0, head = 0, nod = 0;
  for (const [start, side] of [[0.4, -1], [1.4, 1], [2.4, -1]] as const) {
    const watch = ramp(t, start, start + 0.25) - ramp(t, start + 0.85, start + 1.05);
    const fall = ramp(t, start + 0.1, start + 0.8);
    dx += side * 16 * watch * (1 - 0.6 * fall);
    dy += watch * (-16 + 28 * fall);
    head += side * 8 * watch * (1 - 0.5 * fall);
    nod += blinkAt(t, start + 0.75, 0.3);
  }
  const joy = ramp(t, 3.5, 3.8) - ramp(t, 4.9, 5.3);
  const claps = blinkAt(t, 3.85, 0.3) + blinkAt(t, 4.3, 0.3);
  const [hop, squash] = jump(t, 3.55, 46);
  return compose({
    front: joy > 0.01 ? clappingPaws(30 * joy + 22 * min(1, claps)) : restingPaws(0), breath, dy: hop, squash,
    head, headDrop: 24 * nod, ears: 8 * joy + 5 * min(1, nod), tail: 4 * sin((TAU * t) / 3) + 10 * joy * sin((TAU * t) / 0.4),
    eyeArt: joy > 0.4 ? art.happyEyes : openEyes(dx, dy, blinkAt(t, 5.55)),
    mouth: joy > 0.4 ? "big" : "gentle", blush: 0.35 + 0.5 * joy,
  });
}

/** A flashcard that turns over: its width closes and opens again, and the back has writing. */
function flipCard(turn: number) {
  const width = cos(turn * PI);
  const writing = width < 0 ? `<path d="M530,690 H726 M530,730 H726 M530,770 H660" fill="none" stroke="#e98ca0" stroke-width="14" stroke-linecap="round"/>` : "";
  return move(card + writing, `translate(628 0) scale(${max(0.04, abs(width)).toFixed(3)} 1) translate(-628 0)`);
}

/** Dozes, wakes when the clock rings, turns its card over to check the answer, then dozes again. */
function onboardReview(t: number) {
  const awake = ramp(t, 1.9, 2.15) - ramp(t, 5.3, 5.85);
  const asleep = 1 - awake;
  const slow = sin((TAU * t) / 3);
  const [hop, squash] = jump(t, 1.95, 56);
  const startled = t >= 1.95 && t < 2.6;
  const holds = ramp(t, 2.65, 3) - ramp(t, 4.9, 5.25);
  const turn = ramp(t, 3.35, 3.75) - ramp(t, 4.45, 4.85);
  const pleased = t >= 3.8 && t < 4.5;
  const held = faded(move(move(flipCard(turn), "translate(0 34)"), `translate(0 ${(-30 - 26 * ramp(t, 3, 3.4) + 26 * ramp(t, 4.7, 5)).toFixed(1)})`), holds);
  const breath = (1 - cos((TAU * t) / 3)) / 2;
  return compose({
    front: held + move(clappingPaws(5 * holds), `translate(0 ${(-28 * holds - breath * 7).toFixed(1)})`),
    breath, dy: hop, squash,
    head: 9 * asleep - 5 * holds * turn, headDrop: asleep * (30 + 8 * slow) - 10 * (ramp(t, 1.95, 2.1) - ramp(t, 2.5, 2.8)),
    ears: -12 * asleep + 9 * (ramp(t, 1.95, 2.1) - ramp(t, 2.6, 3)), tail: -6 * asleep + 9 * awake * sin((TAU * t) / 0.8),
    eyeArt: awake < 0.5 ? sleepEyes : pleased ? art.happyEyes : openEyes(0, holds * 16, blinkAt(t, 3.05)),
    mouth: awake < 0.5 ? "closed" : startled ? "oh" : pleased ? "big" : "gentle",
    blush: 0.35 + (pleased ? 0.4 : 0),
  });
}

/** Looks along the medals one by one, jumps twice for joy, then winks and waves. */
function onboardGrow(t: number) {
  const breath = (1 - cos((TAU * t) / 3)) / 2;
  const look = ramp(t, 0.25, 0.55) - ramp(t, 2.3, 2.55);
  const sweep = -1 + 2 * ramp(t, 0.6, 2.2);
  const up = ramp(t, 2.45, 2.65) - ramp(t, 4.1, 4.35);
  const [a, squashA] = jump(t, 2.55, 90);
  const [b, squashB] = jump(t, 3.35, 120);
  const wave = ramp(t, 4.4, 4.65) - ramp(t, 5.5, 5.8);
  const flap = up * 14 * sin((TAU * t) / 0.4);
  const left = max(up, wave);
  return compose({
    back: faded(rotate(art.waveArmL, up > wave ? -10 + flap : 4 + 15 * sin((TAU * (t - 4.4)) / 0.5), 455, 615), left * 1.6) + faded(rotate(art.waveArmR, 10 - flap, 797, 615), up * 1.6),
    front: faded(art.restArmL, 1 - left * 1.6) + faded(art.restArmR, 1 - up * 1.6),
    breath, dy: a + b, squash: squashA + squashB,
    head: look * sweep * 10 - 7 * wave, headDrop: -12 * look,
    ears: 8 * up + 4 * look, tail: 4 * sin((TAU * t) / 3) + 14 * up * sin((TAU * t) / 0.4),
    eyeArt: up > 0.4 ? art.happyEyes : wave > 0.5 ? winkEyes : openEyes(look * sweep * 17, -13 * look, blinkAt(t, 5.75)),
    mouth: up > 0.4 || wave > 0.5 ? "big" : "gentle", blush: 0.35 + 0.5 * up + 0.3 * wave,
  });
}


const ABII = { create: onboardCreate, review: onboardReview, grow: onboardGrow };
const PLACE = `translate(${(195 - 627 * 0.3).toFixed(1)} 112) scale(0.3)`;

// ---- Vector scenes, drawn on a 390 x 520 board ----

const r = (x: number, y: number, w: number, h: number, rx: number, fill: string, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x: number, y: number, rad: number, fill: string, extra = "") => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${extra}/>`;
const p = (d: string, fill: string, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const lines = (x: number, y: number, w: number, n: number, gap: number) =>
  Array.from({ length: n }, (_, i) => r(x, y + i * gap, i === n - 1 ? w * 0.6 : w, 3, 1.5, "#F4B8C6")).join("");
const grad = (id: string, from: string, to: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const full = (fill: string, y = 0, h = 520) => r(-OVERSCAN, y, 390 + 2 * OVERSCAN, h, 0, fill);
const cloud = (x: number, y: number, s: number, o = 1) =>
  `<g transform="translate(${x.toFixed(1)} ${y}) scale(${s})" opacity="${o}">${c(0, 0, 18, "#FFFFFF")}${c(22, -8, 24, "#FFFFFF")}${c(48, 0, 18, "#FFFFFF")}${r(-18, -2, 84, 20, 10, "#FFFFFF")}</g>`;
const svg = (content: string, wide = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${wide ? -OVERSCAN : 0} 0 ${wide ? 390 + 2 * OVERSCAN : 390} 520">${content}</svg>`;
const swing = (t: number) => sin((t / ONBOARDING_LOOP) * TAU);

/** A flashcard pinned to the wall; it sways a little from its pin. */
const pinned = (x: number, y: number, a: number, t: number, ph: number) =>
  `<g transform="rotate(${(a + 2.2 * sin((t / ONBOARDING_LOOP) * TAU + ph)).toFixed(2)} ${x + 36} ${y + 6})">${r(x + 3, y + 5, 72, 52, 8, "#000000", 'opacity=".05"')}${r(x, y, 72, 52, 8, "#FFFFFF")}${lines(x + 12, y + 20, 48, 3, 9)}${c(x + 36, y + 7, 5, "#F8769C")}</g>`;

/** Each medal swells while Abii looks at it. */
function medal(x: number, ring: string, t: number, ph: number, at: number) {
  const y = x === 38 || x === 352 ? 204 : 215;
  const d = abs(t - at) / 0.35;
  const scale = d >= 1 ? 1 : 1 + 0.32 * (1 - d * d);
  return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(3)}) translate(${-x} ${-y}) rotate(${(5 * sin((t / ONBOARDING_LOOP) * TAU * 2 + ph)).toFixed(2)} ${x} ${y - 30})">${p(`M${x - 11} ${y - 34}h9l5 26h-9z`, "#E98A9C")}${p(`M${x + 11} ${y - 34}h-9l-5 26h9z`, "#F7AFC0")}${c(x, y, 17, ring)}${c(x, y, 11.5, "#FFF8F1")}${p(`M${x} ${y - 7}l2.1 4.4 4.8.6-3.5 3.3.9 4.7-4.3-2.3-4.3 2.3.9-4.7-3.5-3.3 4.8-.6z`, ring)}</g>`;
}

/** Three cards that drop onto the desk and stack. */
function drops(t: number) {
  const ease = (v: number) => min(1, max(0, v)) ** 2;
  const fade = 1 - ease((t - 5.3) / 0.55);
  if (fade <= 0) return "";
  return ([[0.4, 40, 384, -7], [1.4, 332, 376, 5], [2.4, 52, 368, -3]] as const)
    .map(([start, from, y, tilt]) => {
      if (t < start) return "";
      const k = min(1, (t - start) / 0.8);
      const x = from + (96 - from) * k;
      const top = -40 + (y + 40) * ease(k);
      return `<g opacity="${fade.toFixed(2)}" transform="translate(${x.toFixed(1)} ${top.toFixed(1)}) rotate(${(tilt + (1 - k) * 40 * Math.sign(96 - from)).toFixed(1)} 28 9)">${r(0, 0, 56, 18, 5, "#FFFFFF", 'stroke="#F4B8C6" stroke-width="1.5"')}${lines(9, 5, 36, 2, 6)}</g>`;
    })
    .join("");
}

function clock(t: number) {
  const ring = t > 1.7 && t < 2.9 ? sin(t * 40) * 9 : 0;
  return `<g transform="rotate(${ring.toFixed(1)} 310 392)">${c(296, 354, 9, "#D9547D")}${c(324, 354, 9, "#D9547D")}${r(296, 386, 6, 10, 3, "#D9547D")}${r(318, 386, 6, 10, 3, "#D9547D")}${c(310, 372, 22, "#F8769C")}${c(310, 372, 16, "#FFF8F1")}${p("M310 362v10l7 5", "none", 'stroke="#30262B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"')}</g>`;
}

type Layers = {
  /** Still background, drawn wider than the page. */
  back: string;
  /** Moving parts of the background, on the same wide board. */
  life: (t: number) => string;
  /** Still things in front of Abii. */
  front: string;
  /** Moving things in front of Abii. */
  props: (t: number) => string;
};

export const SCENES: Record<OnboardingScene, Layers> = {
  create: {
    back: svg(`<defs>${grad("wall", "#FFF4F1", "#FBE4E6")}${grad("sky", "#DCEFFB", "#FFF6DC")}</defs>
      ${full("url(#wall)")}${r(24, 82, 116, 170, 54, "#EBC096")}${r(34, 92, 96, 150, 44, "url(#sky)")}${c(104, 128, 16, "#FFD98A")}${r(18, 248, 128, 10, 5, "#F3D0AB")}`, true),
    life: (t) => svg(`<defs><clipPath id="pane"><rect x="34" y="92" width="96" height="150" rx="44"/></clipPath></defs>
      <g clip-path="url(#pane)">${cloud(52 + 8 * swing(t), 170, 0.6)}${c(48, 244, 34, "#C3DDAF")}${c(104, 250, 40, "#AFD19B")}</g>
      ${r(79, 92, 6, 150, 0, "#EBC096")}${r(34, 166, 96, 6, 0, "#EBC096")}
      ${pinned(296, 100, -6, t, 0)}${pinned(308, 180, 7, t, 2)}${pinned(294, 260, 3, t, 4)}`, true),
    front: svg(`${p("M0 440h390v80H0z", "#F4DCD6")}${r(34, 410, 16, 100, 6, "#E9BC92")}${r(340, 410, 16, 100, 6, "#E9BC92")}${r(50, 420, 290, 66, 6, "#F2CFAC")}${r(12, 392, 366, 26, 12, "#F9DFC2")}${r(12, 410, 366, 8, 4, "#EBC39B")}
      ${r(36, 376, 62, 17, 4, "#FFF4EA")}${r(40, 358, 54, 18, 4, "#E57F93")}${r(46, 363, 48, 8, 0, "#FFF8F1")}
      ${p("M312 360h34l-5 32h-24z", "#F7AFC0")}${r(318, 340, 4, 24, 2, "#AFD19B", 'transform="rotate(-12 320 362)"')}${r(330, 336, 4, 28, 2, "#F2C66A")}${r(339, 342, 4, 22, 2, "#E57F93", 'transform="rotate(12 340 362)"')}`),
    props: (t) => svg(drops(t)),
  },
  review: {
    back: svg(`<defs>${grad("sky", "#DDEFFB", "#FFF2E4")}</defs>${full("url(#sky)")}${c(316, 132, 28, "#FFD98A")}${c(316, 132, 42, "#FFD98A", 'opacity=".25"')}
      ${p("M-130 345Q-60 340 0 330Q90 282 200 322T390 306Q450 295 520 300V520H-130z", "#D7E9C4")}${r(44, 268, 14, 90, 7, "#D9A67C")}${c(50, 250, 42, "#AFD19B")}${c(22, 280, 28, "#C3DDAF")}${c(82, 274, 30, "#BCD9A8")}
      ${r(330, 244, 9, 120, 4, "#D9A67C")}${r(298, 214, 74, 66, 12, "#FFFFFF")}${r(298, 214, 74, 20, 10, "#F8769C")}${r(298, 226, 74, 8, 0, "#F8769C")}${[0, 1].map((row) => [0, 1, 2, 3].map((col) => r(308 + col * 14, 242 + row * 14, 8, 8, 2, row === 1 && col === 1 ? "#D9547D" : "#F6D3DC")).join("")).join("")}
      ${p("M-130 385Q-60 400 0 392Q120 352 250 386T390 374Q460 362 520 370V520H-130z", "#C3DDAF")}`, true),
    life: (t) => svg(`${cloud(30 + 14 * swing(t), 104, 0.95)}${cloud(196 + 10 * sin((t / ONBOARDING_LOOP) * TAU + 2), 190, 0.6, 0.85)}`, true),
    front: svg(`${p("M0 452Q195 430 390 452V520H0z", "#AFD19B")}${r(56, 420, 16, 76, 6, "#D9A67C")}${r(318, 420, 16, 76, 6, "#D9A67C")}${r(50, 418, 290, 58, 8, "#E9C29C")}${r(50, 418, 290, 8, 0, "#D9A67C", 'opacity=".4"')}${r(24, 394, 342, 26, 12, "#F2CFAC")}${r(24, 412, 342, 8, 4, "#E3B68C")}
      <g transform="rotate(-7 80 386)">${r(52, 372, 56, 24, 5, "#FFFFFF")}${lines(62, 379, 36, 2, 7)}</g><g transform="rotate(4 104 390)">${r(78, 380, 52, 16, 4, "#FFF1F5")}</g>
      ${[[24, 476], [146, 498], [252, 472], [362, 494]].map(([x = 0, y = 0]) => [0, 1, 2, 3, 4].map((i) => c(x + 6 * cos((i * TAU) / 5), y + 6 * sin((i * TAU) / 5), 4.4, "#FFF8F1")).join("") + c(x, y, 3.6, "#F2C66A")).join("")}`),
    props: (t) => svg(clock(t)),
  },
  grow: {
    back: svg(`<defs>${grad("sky", "#D9D4F2", "#FFD9C4")}</defs>${full("url(#sky)")}${c(195, 330, 112, "#FFC98F", 'opacity=".45"')}${c(195, 330, 78, "#FFD98A")}
      ${p("M-140 150Q-75 135 -10 150Q195 206 400 150Q465 135 530 150", "none", 'stroke="#B98A9E" stroke-width="3"')}
      ${p("M-130 390Q-60 375 0 356Q80 296 180 350T390 322Q460 305 520 320V520H-130z", "#E9A8B6")}${p("M-130 420Q-60 420 0 398Q130 340 250 392T390 380Q460 368 520 385V520H-130z", "#D98FA4")}`, true),
    life: (t) => svg(`${[[40, 74], [110, 122], [296, 60], [350, 140], [236, 108]].map(([x = 0, y = 0], i) => c(x, y, 2.4, "#FFFFFF", `opacity="${(0.55 + 0.45 * sin((t / ONBOARDING_LOOP) * TAU * 2 + i * 1.7)).toFixed(2)}"`)).join("")}
      ${medal(38, "#F2C66A", t, 0, 0.75)}${medal(88, "#B9C4D6", t, 1.4, 1.15)}${medal(302, "#D9A67C", t, 2.6, 1.75)}${medal(352, "#F8769C", t, 4, 2.15)}`, true),
    front: svg(`${p("M0 412Q100 372 196 394T390 402V520H0z", "#C3DDAF")}${p("M0 458Q190 428 390 456V520H0z", "#AFD19B")}
      ${r(318, 306, 6, 98, 3, "#8E6A74")}${p("M324 308q22-8 44 4l-8 14 8 14q-22-10-44-2z", "#F8769C")}
      ${[[44, 440], [96, 486], [300, 476], [356, 444]].map(([x = 0, y = 0]) => c(x, y, 8, "#F7AFC0") + c(x, y, 3, "#FFF8F1")).join("")}`),
    props: () => svg(""),
  },
};

/** Abii at one moment of a scene, on the same 390 x 520 board. */
export const onboardingAbii = (scene: OnboardingScene, seconds: number) =>
  svg(`<defs>${art.defs}</defs><g transform="${PLACE}">${ABII[scene](seconds)}</g>`);
