// Curling ironwork for the edge of a card, drawn once and tinted to the tree's colour.
import type { Theme } from "./theme.ts";

type XY = [number, number];
const n = (v: number) => v.toFixed(1);

/** A tapering stem that curls in on itself and ends in a bead. k0 and k1 are how tightly it turns at its foot and at its tip. */
function curl(x: number, y: number, dir: number, len: number, k0: number, k1: number, w: number): string {
  const left: XY[] = [], right: XY[] = [], steps = 34, ds = len / steps;
  let a = dir;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, half = (w / 2) * (1 - u * 0.68);
    left.push([x + Math.sin(a) * half, y - Math.cos(a) * half]); right.push([x - Math.sin(a) * half, y + Math.cos(a) * half]);
    if (i === steps) break;
    a += (k0 + (k1 - k0) * u ** 1.6) * ds; x += Math.cos(a) * ds; y += Math.sin(a) * ds;
  }
  const r = n(w * 0.36), s = right[steps];
  return `<path d="M${left.map((p) => p.map(n).join(" ")).join("L")}A${r} ${r} 0 1 1 ${s.map(n).join(" ")}L${right.reverse().slice(1).map((p) => p.map(n).join(" ")).join("L")}Z"/>`;
}

const EDGE = 320;
const mirror = (art: string) => art + `<g transform="matrix(-1 0 0 1 ${EDGE} 0)">${art}</g>`;

/** One stretch of the top edge, 320 by 100, the same from left and right so it can repeat. */
const edge = `<g class="b">${mirror(`<path d="M20 90C6 78 1 62 7 44C18 54 26 70 30 90Z"/><path d="M100 90C102 74 112 62 128 58C126 74 120 84 112 90Z"/>`)}</g>
  <g class="a">${mirror(curl(34, 94, -1.98, 206, 0.0075, 0.118, 15) + curl(148, 94, -1.7, 122, -0.002, -0.14, 13))}</g>
  <path class="b" d="M160 26C172 44 172 62 160 86C148 62 148 44 160 26Z"/><circle class="b" cx="160" cy="16" r="6"/>
  <path class="a" d="M-4 87H${EDGE + 4}V104H-4Z"/>`;

/** The top left corner, 100 by 100, the same on both sides of its diagonal. */
const half = curl(94, 82, -2.35, 142, 0.006, 0.115, 14);
const corner = `<path class="b" d="M92 92C70 76 60 60 40 48C26 40 16 26 8 8C26 16 40 26 48 40C60 60 76 70 92 92Z"/><g class="a">${half}<g transform="matrix(0 1 1 0 0 0)">${half}</g></g>
  <path class="a" d="M104 87H87V104H104Z"/><circle class="b" cx="88" cy="88" r="10"/>`;

/** The whole border, to be cut in nine: corners of 100, edges of 320, drawn at twice that. */
export function scrollwork(t: Theme) {
  const size = EDGE + 200, ink = `oklch(0.36 ${t.c} ${t.h2})`, style = `.a{fill:oklch(0.82 ${t.c * 0.95} ${t.h})}.b{fill:oklch(0.92 ${t.c * 0.5} ${t.h2})}`;
  const art = [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} ${size / 2} ${size / 2})"><svg x="100" width="${EDGE}" height="100" viewBox="0 0 ${EDGE} 100">${edge}</svg><svg width="100" height="100">${corner}</svg></g>`).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}" viewBox="0 0 ${size} ${size}"><style>${style}</style><g stroke="${ink}" stroke-width="3" stroke-linejoin="round">${art}</g></svg>`)}")`;
}

/** The cross that folds the card away: a straight X, each tip parting into a mirrored pair of curls.
    Keep it mirrored: curls that all turn the same way make a pinwheel, which reads as something else entirely. */
const tip = curl(30, -1, -1, 19, -0.1, -0.3, 6);
const arm = `<path d="M0-5L31-4C36-3 38-2 40 0C38 2 36 3 31 4L0 5Z"/>${tip}<g transform="scale(1 -1)">${tip}</g>`;
export const curlyCross = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46"/>${[45, 135, 225, 315].map((a) => `<g transform="rotate(${a})">${arm}</g>`).join("")}</svg>`;
