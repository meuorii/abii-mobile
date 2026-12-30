// The Welcome scene from the approved mockup, on a loop: Abii studies at a desk, stands up, waves and sits down again.
import { ABII_CLIPS, abiiFrame, type AbiiMood } from "./abii-frames";

const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const lines = (x: number, y: number, w: number, n: number, gap: number) =>
  Array.from({ length: n }, (_, i) => rect(x, y + i * gap, w, 2.6, 1.3, "#F4B8C6")).join("");
const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 520" preserveAspectRatio="xMidYMax slice">${content}</svg>`;

/** Static layer behind Abii. */
export const WELCOME_ROOM = svg(`<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1F4"/><stop offset="1" stop-color="#FBE3E4"/></linearGradient><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F4FB"/><stop offset="1" stop-color="#FFF6DC"/></linearGradient><clipPath id="pane"><rect x="312" y="64" width="100" height="232"/></clipPath></defs>
${rect(0, 0, 390, 520, 0, "url(#wall)")}
<path d="M312 70 70 330 40 300 312 30Z" fill="#FFFFFF" opacity=".35"/><path d="M312 190 130 390 108 368 312 150Z" fill="#FFFFFF" opacity=".28"/>
${rect(302, 54, 110, 254, 8, "#EBC096")}<g clip-path="url(#pane)">${rect(312, 64, 100, 232, 0, "url(#sky)")}${dot(398, 96, 26, "#CBE3B4")}${dot(372, 120, 17, "#DCEBC2")}${dot(392, 150, 22, "#BFDCA8")}${dot(376, 232, 19, "#D3E7BC")}${dot(398, 258, 28, "#BFDCA8")}${dot(366, 276, 16, "#E3EFC9")}</g>
${rect(312, 176, 90, 8, 0, "#EBC096")}${rect(290, 306, 100, 11, 3, "#F3D0AB")}
${rect(46, 150, 118, 12, 4, "#F1CDA6")}${rect(52, 162, 106, 5, 2, "#000000", 'opacity=".06"')}${rect(70, 94, 26, 56, 4, "#E98A9C")}${rect(97, 90, 16, 60, 3, "#FFF8F1")}${rect(114, 104, 18, 46, 3, "#F7AFC0")}
<path d="M136 134h20l-3 16h-14z" fill="#FFF8F1"/>${dot(141, 128, 8, "#AFD19B")}${dot(150, 124, 9, "#C3DDAF")}${dot(154, 134, 6, "#AFD19B")}
${rect(214, 284, 110, 130, 34, "#F0A3AE")}${rect(224, 294, 90, 110, 26, "#F6B7C0")}`);

/** Static layer in front of Abii. */
export const WELCOME_DESK = svg(`<ellipse cx="195" cy="492" rx="188" ry="12" fill="#C98F76" opacity=".16"/>
${rect(34, 392, 16, 100, 6, "#E9BC92")}${rect(340, 392, 16, 100, 6, "#E9BC92")}${rect(50, 388, 290, 82, 6, "#F2CFAC")}${rect(50, 388, 290, 10, 0, "#DDAF86", 'opacity=".45"')}
${rect(12, 368, 366, 24, 11, "#F9DFC2")}${rect(12, 384, 366, 8, 4, "#EBC39B")}
<path d="M126 360q34-9 69 4 35-13 69-4l6 16q-40-6-75 6-35-12-75-6z" fill="#E98A9C"/><path d="M129 357q34-9 66 5v15q-32-10-68-5zM261 357q-34-9-66 5v15q32-10 68-5z" fill="#FFF8F1"/>
<g transform="rotate(2 160 365)">${lines(138, 361, 42, 2, 6)}</g><g transform="rotate(-2 228 365)">${lines(210, 361, 42, 2, 6)}</g>
${rect(34, 352, 62, 17, 4, "#FFF4EA")}${rect(40, 357, 56, 8, 0, "#EFDCCB")}${rect(38, 334, 56, 18, 4, "#E57F93")}${rect(44, 339, 50, 8, 0, "#FFF8F1")}
${rect(286, 358, 56, 11, 4, "#F7AFC0")}${rect(289, 348, 52, 11, 4, "#E98A9C")}${rect(290, 337, 52, 12, 4, "#FFF8F1")}${lines(301, 341, 26, 2, 4)}
<g transform="rotate(8 110 380)">${rect(86, 376, 42, 7, 3, "#E57F93")}<path d="M128 376l11 3.5-11 3.5z" fill="#F3D0AB"/>${rect(90, 376, 5, 7, 0, "#FFF8F1")}</g>`);

const SCALE = 0.27;
const LEFT = 195 - 627 * SCALE;
const SITTING = 143;
const STANDING = 104;
const STAND_AT = 2;
const WAVE_AT = STAND_AT + 0.25;
const IDLE_AT = WAVE_AT + ABII_CLIPS.welcome.duration;
const SIT_AT = IDLE_AT + 0.8;
const SIT_FOR = 0.7;
export const WELCOME_LOOP = SIT_AT + SIT_FOR;
/** Shown when the person asked for reduced motion: standing and smiling. */
export const WELCOME_STILL = IDLE_AT;

const bounce = (p: number) => {
  const v = Math.min(1, Math.max(0, p));
  return 1 + 2.4 * Math.pow(v - 1, 3) + 1.4 * Math.pow(v - 1, 2);
};
const smooth = (p: number) => {
  const v = Math.min(1, Math.max(0, p));
  return v * v * (3 - 2 * v);
};

const CARD_FADE = 0.25;
/** hero-review starts showing the card off after this, which would no longer match the idle pose. */
const CALM_UNTIL = 1.5;

// The art's own <defs> comes first. Keep it outside the group; a clip may add more of its own later.
function split(mood: AbiiMood, at: number) {
  const frame = abiiFrame(mood, at);
  const cut = frame.indexOf("</defs>") + "</defs>".length;
  return [frame.slice(0, cut), frame.slice(cut)] as const;
}

export function welcomeAbii(seconds: number) {
  const t = seconds % WELCOME_LOOP;
  const rise = t < STAND_AT ? 0 : t < SIT_AT ? bounce((t - STAND_AT) / 0.8) : 1 - smooth((t - SIT_AT) / SIT_FOR);
  const [mood, at]: [AbiiMood, number] =
    t < STAND_AT - CARD_FADE ? ["hero-review", Math.min(t, CALM_UNTIL)]
    : t < WAVE_AT ? ["idle", Math.max(0, t - STAND_AT)]
    : t < IDLE_AT ? ["welcome", t - WAVE_AT]
    : ["idle", (t - IDLE_AT) % ABII_CLIPS.idle.duration];
  const [defs, art] = split(mood, at);
  // The flashcards fade out before Abii stands and back in once seated, instead of popping.
  // Both happen while seated, where the two poses line up.
  const leaving = t >= STAND_AT - CARD_FADE && t < STAND_AT;
  const returning = t > WELCOME_LOOP - CARD_FADE;
  const card = leaving ? (STAND_AT - t) / CARD_FADE : returning ? (t - (WELCOME_LOOP - CARD_FADE)) / CARD_FADE : 0;
  const holding = card > 0 ? `<g opacity="${card.toFixed(2)}">${split("hero-review", leaving ? CALM_UNTIL : 0)[1]}</g>` : "";
  const y = SITTING + (STANDING - SITTING) * rise;
  return svg(`${defs}<g transform="translate(${LEFT.toFixed(2)} ${y.toFixed(2)}) scale(${SCALE})">${art}${holding}</g>`);
}
