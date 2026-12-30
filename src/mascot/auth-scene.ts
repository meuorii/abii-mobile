// The account scenes from the approved mockups: a room, Abii in its own pose, and furniture in front.
// Abii comes from the official art. Only the poses are new, and they live here so the shared frames stay identical to web.
import * as a from "./abii-art";

export type SceneKind = "login" | "register" | "forgot" | "verify";
/** A short answer to something the person did. */
export type Reaction = "happy" | "sad" | "nod";

const R=(x:number,y:number,w:number,h:number,r:number,f:string,e="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C=(x:number,y:number,r:number,f:string,e="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const P=(d:string,f:string,e="")=>`<path d="${d}" fill="${f}" ${e}/>`;
const wall=(top:string,bot:string)=>`<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs>${R(0,0,390,280,0,"url(#wall)")}`;
const beams=P("M310 0 120 190 96 168 270 0Z","#FFFFFF",'opacity=".3"')+P("M390 40 250 180 232 162 390 4Z","#FFFFFF",'opacity=".22"');
const plant=(x:number,y:number)=>P(`M${x-11} ${y}h22l-3 20h-16z`,"#FFF8F1")+C(x-7,y-7,9,"#AFD19B")+C(x+4,y-13,11,"#C3DDAF")+C(x+10,y-3,8,"#AFD19B");
const books=(x:number,y:number)=>R(x,y-40,13,40,3,"#E98A9C")+R(x+16,y-46,11,46,3,"#FFF8F1")+R(x+30,y-34,13,34,3,"#F7AFC0");

const ROOMS: Record<SceneKind, string> = {
 // Login: the door of the study room, a coat hook and a low counter.
 login: wall("#FFF1F4","#FBE3E4")+
   P("M112 280V112a83 83 0 0 1 166 0V280Z","#EBC096")+P("M123 280V113a72 72 0 0 1 144 0V280Z","#F6D9BA")+
   P("M148 116a47 47 0 0 1 94 0v4h-94z","#E9F4FB")+R(193,69,4,51,0,"#F6D9BA")+C(252,178,6,"#C98F76")+
   R(30,88,62,9,4,"#EBC096")+C(42,103,4,"#C98F76")+C(78,103,4,"#C98F76")+
   P("M62 106h32l6 56a8 8 0 0 1-8 9H64a8 8 0 0 1-8-9z","#E98A9C")+P("M66 108q12-20 24 0","none",'stroke="#C9677E" stroke-width="4"')+R(64,130,28,5,2,"#FFF8F1")+
   R(302,106,66,8,4,"#F1CDA6")+books(312,106)+plant(350,206),
 // Register: a brand new room, morning sun, empty shelves and moving boxes.
 register: wall("#FFF6E8","#FCE6E4")+beams+
   R(268,34,98,126,10,"#EBC096")+R(277,43,80,108,4,"#E9F4FB")+C(338,70,17,"#FFD98A")+P("M277 126q26-30 48-6 14-18 32-4v35h-80z","#CBE3B4")+R(315,43,5,108,0,"#EBC096")+
   R(26,70,100,9,4,"#F1CDA6")+R(26,128,100,9,4,"#F1CDA6")+books(34,70)+plant(104,108)+
   R(28,208,62,52,6,"#E3B583")+R(28,208,62,12,6,"#EFC99B")+R(52,208,13,24,0,"#F7D9B4")+R(42,168,48,40,6,"#EBC096")+R(60,168,12,18,0,"#F7D9B4")+plant(342,232),
 // Forgot password: evening, a moon in the window and a warm desk lamp.
 forgot: wall("#E9CFDC","#F6DCDD")+
   R(32,30,98,116,10,"#B98FA0")+R(41,39,80,98,4,"#6F6390")+C(98,66,15,"#FFE9B0")+C(105,61,13,"#6F6390")+
   C(58,58,2,"#FFF8F1")+C(72,94,1.6,"#FFF8F1")+C(106,108,2,"#FFF8F1")+C(54,118,1.4,"#FFF8F1")+R(79,39,4,98,0,"#B98FA0")+
   P("M326 92 278 214h112l-20-122z","#FFE9B0",'opacity=".45"')+R(344,104,6,116,3,"#C98F76")+P("M318 76h58l-9 30h-40z","#E57F93")+R(326,216,42,8,4,"#C98F76")+
   R(270,48,88,8,4,"#D9A982")+R(282,20,12,28,3,"#E98A9C")+R(297,24,10,24,3,"#FFF8F1"),
 // Verify: the garden, with a mailbox waiting for the code.
 verify: wall("#E4F2FA","#FFF3E6")+C(52,54,22,"#FFE3A3")+
   P("M0 184q70-58 150-20 90-64 240-6v122H0z","#D3E7BC")+P("M0 216q100-44 200-8 100-34 190 2v70H0z","#BFDCA8")+
   C(96,62,13,"#FFFFFF")+C(112,58,17,"#FFFFFF")+C(130,64,12,"#FFFFFF")+
   [14,42,70,98].map(x=>P(`M${x} 232v-58l9-10 9 10v58z`,"#FFF8F1")).join("")+R(8,188,112,7,3,"#F3E3D3")+
   R(324,160,12,110,4,"#C98F76")+P("M298 108a32 32 0 0 1 64 0v52h-64z","#E57F93")+P("M298 108a32 32 0 0 1 32-32 32 32 0 0 0-22 32v52h-10z","#C9677E")+
   R(316,112,36,6,3,"#7A2F43")+R(362,86,5,44,2,"#C98F76")+P("M367 88h19v17h-19z","#F2C66A")+
   R(312,124,42,28,4,"#FFF8F1")+P("M312 127l21 15 21-15","none",'stroke="#E98A9C" stroke-width="3"'),
};
const shadow=`<ellipse cx="195" cy="272" rx="180" ry="8" fill="#8E6B5E" opacity=".13"/>`;
const counter=(top:string,body:string,edge:string)=>shadow+R(62,226,266,54,8,body)+R(50,212,290,22,10,top)+R(50,226,290,8,4,edge);
const FRONTS: Record<SceneKind, string> = {
 login: counter("#F9DFC2","#F2CFAC","#EBC39B")+R(150,244,90,26,13,"#F7D9B4")+plant(84,193)+R(276,199,46,13,4,"#E98A9C")+R(280,189,40,10,3,"#FFF8F1"),
 register: shadow+R(104,220,182,60,6,"#E3B583")+P("M104 220 82 206h56l12 14zM286 220l22-14h-56l-12 14z","#EFC99B")+R(104,220,182,12,0,"#D9A772")+R(180,220,30,36,0,"#F7D9B4")+P("M222 258l10-12 10 12M232 248v22","none",'stroke="#B9835C" stroke-width="3"'),
 forgot: counter("#E8C3A2","#D9AE8C","#C89978")+R(96,240,92,30,7,"#E8C3A2")+R(202,240,92,30,7,"#E8C3A2")+C(142,255,4,"#8E6B5E")+C(248,255,4,"#8E6B5E")+R(78,201,44,11,3,"#F7AFC0")+R(82,191,38,10,3,"#FFF8F1"),
 verify: shadow+R(50,232,290,48,6,"#C9E0B5")+R(50,226,290,10,5,"#F3E3D3")+[62,100,138,176,214,252,290].map(x=>P(`M${x} 280v-58l13-13 13 13v58z`,"#FFF8F1")).join("")+R(50,240,290,9,4,"#EBDCCB")+C(46,262,20,"#AFD19B")+C(344,264,22,"#AFD19B")+C(40,252,6,"#F7AFC0")+C(352,250,6,"#F7AFC0"),
};


const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 280" preserveAspectRatio="xMidYMin slice">${content}</svg>`;

export const ROOM = Object.fromEntries(Object.entries(ROOMS).map(([kind, art]) => [kind, svg(art)])) as Record<SceneKind, string>;
export const FRONT = Object.fromEntries(Object.entries(FRONTS).map(([kind, art]) => [kind, svg(art)])) as Record<SceneKind, string>;
/** Top color of each wall, used behind the status bar. */
export const SKY: Record<SceneKind, string> = { login: "#FFF1F4", register: "#FFF6E8", forgot: "#E9CFDC", verify: "#E4F2FA" };

const g = (content: string, transform: string) => `<g transform="${transform}">${content}</g>`;
const rot = (content: string, degrees: number, x: number, y: number) => g(content, `rotate(${degrees.toFixed(2)} ${x} ${y})`);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number, from: number, to: number) => {
  const v = clamp((t - from) / (to - from));
  return v * v * (3 - 2 * v);
};
const during = (t: number, from: number, to: number, edge = 0.35) => ease(t, from, from + edge) - ease(t, to - edge, to);
const blink = (t: number, at: number) => Math.max(0, 1 - Math.abs(t - at - 0.08) / 0.08);
const tau = Math.PI * 2;
const breathe = (t: number) => (1 - Math.cos((tau * t) / 2.4)) / 2;

type Pose = {
  dy?: number; head?: number; drop?: number; breath?: number; blinkAt?: number; blush?: number; ears?: number; tail?: number;
  mouth?: "closed" | "gentle" | "small" | "big" | "sad";
  eyes?: "open" | "happy" | "sad";
  wave?: number | null;
  clap?: number | null;
};

function otter({ dy = 0, head = 0, drop = 0, breath = 0, mouth = "gentle", eyes = "open", blinkAt = 0, blush = 0.35, ears = 0, tail = 0, wave = null, clap = null }: Pose) {
  let eyeArt: string = a.happyEyes;
  if (eyes !== "happy") {
    const open = Math.max(0.08, 1 - blinkAt);
    eyeArt = g(a.eyeL + a.eyeR, `translate(0 ${(343 * (1 - open)).toFixed(1)}) scale(1 ${open.toFixed(3)})`) + (eyes === "sad" ? a.sadBrows : "");
  }
  const mouths = { closed: a.closedMouth, gentle: a.gentleMouth, small: a.smallMouth, big: a.bigMouth, sad: a.sadMouth };
  const cheeks = [420, 840].map((x) => `<ellipse cx="${x}" cy="447" rx="72" ry="52" fill="url(#abii-blush)"/>`).join("");
  const headArt = g(
    rot(rot(a.earL, -ears, 395, 300) + rot(a.earR, ears, 865, 300) + a.headBase + `<g opacity="${blush}">${cheeks}</g>` + eyeArt + a.nose + mouths[mouth], head, 630, 575),
    `translate(0 ${(drop - breath * 6).toFixed(1)})`,
  );
  const rest = (art: string) => g(art, `translate(0 ${(-breath * 7).toFixed(1)})`);
  let back = "";
  let front = rest(a.restArmL + a.restArmR);
  if (wave !== null) {
    back = rot(a.waveArmL, wave, 455, 615);
    front = a.restArmR;
  }
  if (clap !== null) front = rot(a.restArmL, -clap, 455, 615) + rot(a.restArmR, clap, 797, 615);
  return g(rot(a.tail, tail, 858, 960) + back + a.legs + a.body + front + headArt, `translate(0 ${dy.toFixed(1)})`);
}

// Every loop starts and ends in the same pose.
const POSES: Record<SceneKind, (t: number) => Pose> = {
 // Peeks up from behind the counter, waves, settles.
 login:(t)=>{const up=ease(t,0.2,0.9)-ease(t,5.4,6);const w=during(t,1.1,3.6);return{dy:330*(1-up),breath:breathe(t),
   wave:t>0.8&&t<3.9?(4+14*Math.sin(tau*(t-1.1)/0.6))*w:null,head:-5*w,mouth:w>0.5?"big":"gentle",eyes:t>2&&t<2.8?"happy":"open",blinkAt:blink(t,4.2)+blink(t,4.8),tail:5*Math.sin(tau*t/3),blush:0.35+0.4*w}},
 // Looks around the new room, then a small happy hop with a clap.
 register:(t)=>{const look=during(t,0.4,1.7)*-1+during(t,1.7,3);const joy=during(t,3.3,5.2);const hop=t>3.4&&t<4.6?Math.abs(Math.sin(tau*(t-3.4)/1.2)):0;const c=blink(t,3.8)+blink(t,4.3);
   return{head:11*look,breath:breathe(t),dy:-90*hop,clap:joy>0?30*joy+18*Math.min(1,c*1.4):null,mouth:joy>0.4?"big":"gentle",eyes:joy>0.6?"happy":"open",blinkAt:blink(t,1.6)+blink(t,5.6),ears:6*joy*Math.sin(tau*t/0.5),tail:5*Math.sin(tau*t/3)+8*joy*Math.sin(tau*t/0.5)}},
 // Tilts the head and thinks, one side then the other.
 forgot:(t)=>{const l=during(t,0.5,2.8,0.6),r=during(t,3.1,5.2,0.6);return{head:-13*l+11*r,drop:14*l,breath:breathe(t),mouth:l>0.5?"closed":"gentle",blinkAt:blink(t,1.4)+blink(t,2.2)+blink(t,4),eyes:t>4.4&&t<4.9?"happy":"open",tail:4*Math.sin(tau*t/3),ears:-7*l+4*r}},
 // Turns to the mailbox, waits, then nods.
 verify:(t)=>{const look=during(t,0.4,3,0.5);const nod=t>3.4&&t<4.8?Math.abs(Math.sin(tau*(t-3.4)/1.4)):0;return{head:13*look,drop:34*nod,breath:breathe(t),eyes:t>3.6&&t<4.9?"happy":"open",blinkAt:blink(t,1.5)+blink(t,2.4)+blink(t,5.4),mouth:nod>0.3?"big":"gentle",tail:5*Math.sin(tau*t/3)+10*nod,ears:5*nod}},
};

const hiding = (t: number): Pose => ({ head: -9, breath: breathe(t), eyes: "happy", mouth: "gentle", tail: 4 * Math.sin((tau * t) / 3), blush: 0.6 });

/** `since` counts the seconds from the moment the reaction started. */
const REACTIONS: Record<Reaction, (since: number, t: number) => Pose> = {
  happy: (since, t) => ({ breath: breathe(t), eyes: "happy", mouth: "big", blush: 0.7, drop: 26 * Math.abs(Math.sin((tau * since) / 1.2)) * (since < 1.2 ? 1 : 0), ears: 5 * Math.sin((tau * since) / 0.6), tail: 9 * Math.sin((tau * since) / 0.6) }),
  sad: (since, t) => ({ breath: breathe(t), eyes: "sad", mouth: "sad", head: -6 * ease(since, 0, 0.3), drop: 22 * ease(since, 0, 0.3), ears: -12 * ease(since, 0, 0.3), tail: -8, blush: 0.2 }),
  nod: (since, t) => ({ breath: breathe(t), drop: 24 * Math.sin(Math.PI * clamp(since / 0.35)) }),
};

export const LOOP: Record<SceneKind, number> = { login: 6, register: 6, forgot: 6, verify: 6 };
/** Shown when the person asked for reduced motion. */
export const STILL: Record<SceneKind, number> = { login: 4.4, register: 0, forgot: 1.6, verify: 0 };
export const REACTION_SECONDS: Record<Reaction, number> = { happy: 1.6, sad: 2.2, nod: 0.35 };

const SCALE = 0.23;

export function abiiInScene(kind: SceneKind, seconds: number, { hidden = false, reaction }: { hidden?: boolean; reaction?: { mood: Reaction; since: number } } = {}) {
  const t = seconds % LOOP[kind];
  const pose = hidden ? hiding(seconds) : reaction ? REACTIONS[reaction.mood](reaction.since, seconds) : POSES[kind](t);
  return svg(`<defs>${a.defs}</defs>${g(otter(pose), `translate(${(195 - 627 * SCALE).toFixed(2)} 18) scale(${SCALE})`)}`);
}
