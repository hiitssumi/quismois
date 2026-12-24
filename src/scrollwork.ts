// Soft painted scrolls that run around the inside of a card, tinted to the tree's colour.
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

const EDGE = 640;
const at = (x: number, y: number, art: string, turn = 0, flip = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1 ${flip})">${art}</g>`;
const leaf = (len: number, w: number) => `<path d="M0 0C${n(len * 0.25)} ${n(-w)} ${n(len * 0.7)} ${n(-w)} ${len} 0C${n(len * 0.65)} ${n(w * 0.25)} ${n(len * 0.3)} ${n(w * 0.5)} 0 0Z"/>`;
const mirror = (art: string) => art + `<g transform="matrix(-1 0 0 1 ${EDGE} 0)">${art}</g>`;

/** Where the vine's wandering stem lies, and which way it is heading. */
const wave = (x: number) => 52 + 17 * Math.cos((Math.PI * x) / 100);
const heading = (x: number) => Math.atan(-0.17 * Math.PI * Math.sin((Math.PI * x) / 100));
/** The stem swells on the slopes and thins at each bend. */
const girth = (x: number) => 6.5 + 7.5 * Math.sin((Math.PI * x) / 100) ** 2;
function stem(to: number) {
  const up: string[] = [], down: string[] = [];
  for (let x = -2; x <= to; x += 4) {
    const a = heading(x), px = Math.sin(a) * girth(x) / 2, py = Math.cos(a) * girth(x) / 2;
    up.push(`${n(x + px)} ${n(wave(x) - py)}`); down.unshift(`${n(x - px)} ${n(wave(x) + py)}`);
  }
  return `<path d="M${up.join("L")}L${down.join("L")}Z"/>`;
}
const shoot = (x: number, len: number, k0: number, k1: number, w: number) => curl(x, wave(x), heading(x), len, k0, k1, w);
const sprig = (x: number, len: number, w: number, turn: number) => at(x, wave(x), leaf(len, w), (heading(x) * 180) / Math.PI + turn, Math.sign(turn));

/** One long stretch of the top edge, 640 by 100, the same from left and right. */
const leaves = mirror(`${sprig(4, 38, 9, -62)}${sprig(66, 42, 9, -34)}${sprig(120, 34, 8, 50)}${sprig(166, 42, 9, 30)}${sprig(222, 36, 8, -52)}${sprig(238, 34, 8, 40)}<circle cx="112" cy="16" r="3.6"/><circle cx="204" cy="90" r="3.6"/><circle cx="34" cy="26" r="3.6"/>`) + `<path d="M320 44C329 58 329 72 320 88C311 72 311 58 320 44Z"/><circle cx="320" cy="20" r="4"/>`;
const vine = mirror(stem(250) + shoot(249, 142, 0.012, 0.125, girth(250)) + shoot(34, 112, 0.026, 0.125, 9) + shoot(134, 112, -0.026, -0.125, 9));

/** The top left corner, 100 by 100, the same on both sides of its diagonal: the vine arrives from each side and curls up. */
const half = curl(102, wave(0), Math.PI, 138, 0.017, 0.105, girth(0) + 2);
const both = (art: string) => `${art}<g transform="matrix(0 1 1 0 0 0)">${art}</g>`;
const cornerLeaves = at(74, 74, leaf(56, 11), 225) + both(at(84, 70, leaf(30, 8), 150, -1));
/** Beside the cross the vine simply tapers off. */
const stop = both(curl(103, wave(0), Math.PI, 26, 0, -0.01, girth(0)));

/** The whole border, to be cut in nine: corners of 100, edges of 640. `open` leaves the top right corner clear for the cross. */
export function scrollwork(t: Theme, open = false) {
  const size = EDGE + 200;
  // Outline first and fill after, so stems and leaves melt into one another with no seams.
  const paint = (art: string, fill: string, line: string) => `<g stroke="${line}" stroke-width="4" stroke-linejoin="round">${art}</g><g fill="${fill}">${art}</g>`;
  const tint = (l: number, c: number, h: number) => `oklch(${l} ${t.c * c} ${h})`;
  const leafy = (art: string) => paint(art, tint(0.92, 0.4, t.h2), tint(0.8, 0.7, t.h2)), stemmy = (art: string) => paint(art, tint(0.88, 0.6, t.h), tint(0.73, 0.95, t.h));
  const art = [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} ${size / 2} ${size / 2})"><svg x="100" width="${EDGE}" height="100" viewBox="0 0 ${EDGE} 100">${leafy(leaves)}${stemmy(vine)}</svg><svg width="100" height="100">${open && a === 90 ? stemmy(stop) : leafy(cornerLeaves) + stemmy(both(half))}</svg></g>`).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}" viewBox="0 0 ${size} ${size}">${art}</svg>`)}")`;
}

/** The cross that folds the card away: a straight X, each tip parting into a mirrored pair of curls.
    Keep it mirrored: curls that all turn the same way make a pinwheel, which reads as something else entirely. */
const tip = curl(30, -1, -1, 19, -0.1, -0.3, 6);
const arm = `<path d="M0-5L31-4C36-3 38-2 40 0C38 2 36 3 31 4L0 5Z"/>${tip}<g transform="scale(1 -1)">${tip}</g>`;
export const curlyCross = `<svg viewBox="-50 -50 100 100" aria-hidden="true">${[45, 135, 225, 315].map((a) => `<g transform="rotate(${a})">${arm}</g>`).join("")}</svg>`;
