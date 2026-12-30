// Renders the web app's "Classic Abii" sounds (web lib/sounds.ts) to WAV files.
// Run: node scripts/render-sounds.mjs
import { writeFileSync } from "node:fs";

const RATE = 44100;
const MIN = 0.0001;

// [start, frequency, duration, gain, wave, lowpass, detune]
function correct() {
  const tones = [];
  for (const [at, f, d] of [[0, 659.25, 0.16], [0.125, 783.99, 0.18], [0.255, 987.77, 0.25]]) {
    tones.push([at, f, d, 0.115, "sine"], [at + 0.006, f * 2, d * 0.58, 0.018, "sine"], [at, f, d * 0.72, 0.023, "triangle", 2400, -3]);
  }
  return tones;
}

function wrong() {
  return [
    [0, 392, 0.24, 0.09, "sine", 1250], [0, 392, 0.19, 0.026, "triangle", 1250, -4],
    [0.19, 329.63, 0.3, 0.095, "sine", 1150], [0.19, 329.63, 0.24, 0.025, "triangle", 1150, 5],
  ];
}

function complete() {
  const tones = [];
  [523.25, 659.25, 783.99, 659.25, 880].forEach((f, i) => {
    const at = i * 0.145;
    tones.push([at, f, 0.26, 0.075, "sine"], [at + 0.008, f * 2, 0.16, 0.014, "sine"], [at, f, 0.2, 0.018, "triangle", 2600, i % 2 ? 3 : -3]);
  });
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tones.push([0.79, f, 0.48, i === 3 ? 0.026 : 0.038, "sine"], [0.802, f * 2, 0.32, 0.008, "sine"]);
  });
  return tones;
}

function addTone(out, [start, frequency, duration, gain, wave, lowpass, detune = 0]) {
  const f = frequency * 2 ** (detune / 1200);
  const attack = Math.min(0.026, duration * 0.2);
  const tau = Math.max(0.035, (duration - attack) / 3.5);
  let filter;
  if (lowpass) {
    const w = (2 * Math.PI * lowpass) / RATE;
    const alpha = Math.sin(w) / (2 * 10 ** (0.55 / 20));
    const a0 = 1 + alpha;
    const b = (1 - Math.cos(w)) / 2 / a0;
    filter = { b0: b, b1: 2 * b, b2: b, a1: (-2 * Math.cos(w)) / a0, a2: (1 - alpha) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  }
  const first = Math.round(start * RATE);
  const length = Math.round((duration + 0.055) * RATE);
  for (let n = 0; n < length; n++) {
    const t = n / RATE;
    const envelope = t < attack
      ? MIN * (gain / MIN) ** (t / attack)
      : MIN + (gain - MIN) * Math.exp(-(t - attack) / tau);
    const phase = (t * f) % 1;
    const osc = wave === "triangle"
      ? (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * phase))
      : Math.sin(2 * Math.PI * phase);
    let y = osc * envelope;
    if (filter) {
      const x = y;
      y = filter.b0 * x + filter.b1 * filter.x1 + filter.b2 * filter.x2 - filter.a1 * filter.y1 - filter.a2 * filter.y2;
      filter.x2 = filter.x1; filter.x1 = x; filter.y2 = filter.y1; filter.y1 = y;
    }
    // Short fade at the end so the cut-off does not click.
    out[first + n] += y * Math.min(1, (length - n) / (0.008 * RATE));
  }
}

function wav(tones) {
  const seconds = Math.max(...tones.map(([at, , d]) => at + d + 0.055));
  const samples = new Float64Array(Math.ceil(seconds * RATE) + 1);
  for (const tone of tones) addTone(samples, tone);
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((value, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24); header.writeUInt32LE(RATE * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(data.length, 40);
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return { file: Buffer.concat([header, data]), seconds, peak };
}

for (const [name, tones] of Object.entries({ correct: correct(), wrong: wrong(), complete: complete() })) {
  const { file, seconds, peak } = wav(tones);
  writeFileSync(new URL(`../assets/sounds/${name}.wav`, import.meta.url), file);
  console.log(name, `${seconds.toFixed(2)}s`, `peak ${peak.toFixed(2)}`, `${Math.round(file.length / 1024)} KB`);
}
