// The folder drawing from mockup 38, built for whatever width the card gets. No native imports.
export const FOLDER_HEIGHT = 188;

/** One sheet per subject, at most three. An empty folder has none. */
export const folderSheets = (subjects: number) => Math.max(0, Math.min(3, subjects));

const svg = (width: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${FOLDER_HEIGHT}">${body}</svg>`;
const gradient = (id: string, from: string, to: string) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>`;

export function folderLayers(width: number, subjects: number) {
  const w = Math.round(width);
  // Positions were drawn on a 342 wide card.
  const x = (value: number) => Math.round((value * w) / 342);
  const lines = (left: number, top: number, sizes: number[], color = "#E8DDE1") =>
    sizes.map((size, i) => `<rect x="${x(left)}" y="${top + i * 14}" width="${x(size)}" height="5" rx="2.5" fill="${color}"/>`).join("");
  const count = folderSheets(subjects);
  const right = count >= 3 ? `<g transform="rotate(7 ${x(236)} 90)"><rect x="${x(184)}" y="34" width="${x(120)}" height="116" rx="12" fill="#FFE8EF"/>${lines(202, 52, [72, 84, 60], "#F9C3D3")}</g>` : "";
  const left = count >= 2 ? `<g transform="rotate(-6 ${x(100)} 92)"><rect x="${x(34)}" y="34" width="${x(156)}" height="116" rx="12" fill="#FFF4F7"/>${lines(54, 52, [96, 112, 80])}</g>` : "";
  const middle = count >= 1 ? `<g transform="rotate(1.5 ${x(176)} 98)"><rect x="${x(80)}" y="40" width="${x(190)}" height="116" rx="12" fill="#FFFFFF"/><rect x="${x(100)}" y="56" width="${x(58)}" height="8" rx="4" fill="#F8769C"/>${lines(100, 74, [150, 132, 142])}</g>` : "";
  return {
    back: svg(w, `${gradient("back", "#F8769C", "#E95F88")}<path d="M0 22Q0 0 22 0H112Q124 0 132 9L140 18Q146 24 156 24H${w - 22}Q${w} 24 ${w} 46V166Q${w} 188 ${w - 22} 188H22Q0 188 0 166Z" fill="url(#back)"/>`),
    sheets: count ? svg(w, right + left + middle) : null,
    front: svg(w, `${gradient("front", "#FFC4D5", "#FFA9C1")}<path d="M0 102Q0 86 18 86H${w - 18}Q${w} 86 ${w} 102V114H0Z" fill="#30262B" opacity="0.07"/>` +
      `<path d="M0 106Q0 88 20 88H${w - 20}Q${w} 88 ${w} 106V166Q${w} 188 ${w - 22} 188H22Q0 188 0 166Z" fill="url(#front)"/>` +
      `<path d="M14 94Q18 91.5 24 91.5H${w - 24}Q${w - 18} 91.5 ${w - 14} 94" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>`),
  };
}
