// The drawings and held poses of the list cards, from mockups 39 to 41. No native imports.
const svg = (width: number, height: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`;

export const BOOK = {
  width: 52,
  height: 64,
  /** The back board and the lined pages. */
  pages: svg(52, 64, '<rect x="4" y="2" width="46" height="60" rx="7" fill="#C94A72"/><rect x="8" y="5" width="39" height="54" rx="4" fill="#FFFFFF"/>' +
    [[18, 22], [27, 26], [36, 18], [45, 24]].map(([y, w]) => `<rect x="16" y="${y}" width="${w}" height="3" rx="1.5" fill="#E8DDE1"/>`).join("")),
  cover: svg(52, 64, '<rect x="4" y="2" width="44" height="60" rx="7" fill="#F8769C"/><rect x="4" y="2" width="9" height="60" rx="4" fill="#E95F88"/><rect x="20" y="16" width="20" height="5" rx="2.5" fill="#FFFFFF"/><rect x="20" y="26" width="13" height="4" rx="2" fill="#FFC4D5"/><path d="M34 2h8v18l-4-4-4 4z" fill="#FFE8EF"/>'),
  /** Degrees the cover turns on its left edge while held. */
  open: -48,
};

const small = (fill: string, lines = "") => svg(34, 46, `<rect width="34" height="46" rx="8" fill="${fill}"/>${lines}`);
const line = (y: number, width: number, fill: string) => `<rect x="6" y="${y}" width="${width}" height="3" rx="1.5" fill="${fill}"/>`;

export const DECK = {
  left: small("#F9A2BD"),
  right: small("#FFC4D5"),
  middle: small("#FFFFFF", line(10, 14, "#F8769C") + line(18, 22, "#E8DDE1") + line(26, 16, "#E8DDE1")),
  /** How far the side cards sit apart and turn, and how the rest moves. */
  rest: { shift: 6, turn: 12, lift: 0, near: 0, far: 0 },
  held: { shift: 12, turn: 24, lift: -5, near: 3, far: 6 },
};

/** Degrees the sheet behind a flashcard turns. Less on a tall card, so its corners do not swing out. */
export const sheetTilt = (height: number) => Math.min(2.6, 500 / Math.max(1, height));
