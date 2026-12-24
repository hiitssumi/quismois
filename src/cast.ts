// The little cast that lives in the painting, and the chalk drawn round its edges.
import { bone, gallop, INK, leg, sleighWith, svg } from "./art.ts";
import { beast, eye } from "./paper.ts";

const n = (v: number) => v.toFixed(1);
const CREAM = "#f6ecd6", RED = "#c8321f";
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Folded-paper star: light on one face of each point, dark on the other. */
function facet(x: number, y: number, r: number, points: number, turn = -Math.PI / 2, inner = 0.42) {
  let light = "", dark = "";
  const at = (a: number, d: number) => `${n(x + Math.cos(a) * d)} ${n(y + Math.sin(a) * d)}`;
  for (let i = 0; i < points; i++) { const a = turn + (i / points) * Math.PI * 2, q = Math.PI / points; light += `M${n(x)} ${n(y)}L${at(a - q, r * inner)}L${at(a, r)}Z`; dark += `M${n(x)} ${n(y)}L${at(a, r)}L${at(a + q, r * inner)}Z`; }
  return `<path d="${light}" fill="#f7dfa0"/><path d="${dark}" fill="#c98a1e"/>`;
}
const cut = (x: number, y: number, r: number, turn: number) => { let d = ""; for (let i = 0; i < 12; i++) { const a = turn + (i / 12) * Math.PI * 2, k = i % 2 ? r * 0.38 : r * (0.86 + ((i * 7) % 5) * 0.06); d += `${i ? "L" : "M"}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; } return `${d}Z`; };

/** Santa, head and shoulders above the rail of his sleigh, holding up a gold star. */
export const sleigh = (() => {
  const r = seeded(12), spots = (list: number[][]) => `<path fill="${CREAM}" d="${list.map(([x, y]) => cut(x, y, 5.6, r() * 2)).join("")}"/>`;
  return sleighWith(`<g class="santa" transform="translate(78 -47) scale(.62)">
    <path fill="${RED}" d="${bone([[74, 150, 14], [48, 176, 11], [40, 198, 8]])}"/>
    <path fill="${RED}" d="M84 122C64 150 50 196 44 238C80 244 124 244 156 237C152 204 142 172 126 146Z"/>
    ${spots([[72, 178], [94, 196], [66, 214], [88, 226], [116, 222], [138, 216], [112, 196], [62, 168], [134, 190]])}
    <path fill="#e8a183" d="M100 86C118 76 140 88 138 96C150 94 152 106 138 108C136 124 112 130 100 118Z"/><path fill="${RED}" opacity=".45" d="M112 104a9 8 0 1 0 1 0Z"/>${eye(127, 96, INK, 3)}
    <path fill="${CREAM}" d="M82 116C98 116 106 104 110 114C118 120 128 116 136 110C150 146 184 178 226 188C160 206 96 180 82 116Z"/>
    <path fill="none" stroke="#b9b4a8" stroke-width="2" stroke-linecap="round" d="M96 128C108 152 130 172 160 180M112 130C126 150 146 168 176 180M130 126C142 146 160 162 188 174"/>
    <path fill="${RED}" d="M20 6C52 32 96 62 126 82C110 98 98 110 80 122C58 80 36 42 20 6Z"/><path fill="${CREAM}" d="M76 118C94 108 110 94 122 78C130 80 134 86 130 92C118 106 104 118 86 128C78 128 74 124 76 118Z"/>
    ${spots([[42, 36], [58, 56], [76, 58], [68, 78], [90, 76], [84, 98]])}
    <path fill="${RED}" d="${bone([[120, 150, 13], [156, 136, 10], [176, 112, 8]])}"/>${spots([[136, 144], [158, 132]])}<circle cx="180" cy="104" r="8" fill="#e8a183"/>
    <g class="held">${facet(196, 60, 52, 6, -1.42)}</g></g>`);
})();

/** A fox with the night sky in its coat. */
export const fox = (() => {
  const r = seeded(31), at = [[52, 78], [70, 88], [82, 68], [98, 84], [112, 66], [118, 46], [104, 100], [44, 98], [14, 104], [-4, 122], [64, 70]];
  let fur = "";
  for (let i = 0; i < 46; i++) { const u = r(), x = 34 + u * 82, y = 90 + r() * 9; fur += `M${n(x)} ${n(y)}l${n(-3 - r() * 5)} ${n(7 + r() * 7)}`; }
  for (let i = 0; i < 22; i++) { const u = r(); fur += `M${n(26 - u * 40)} ${n(88 + u * 40)}l${n(-7 - r() * 6)} ${n(6 + r() * 8)}`; }
  const body: [number, number, number][][] = [[[40, 80, 18], [80, 76, 18], [112, 72, 19]], [[110, 66, 16], [124, 42, 13], [130, 30, 13]], [[130, 28, 12], [150, 34, 6], [161, 37, 3]], [[122, 20, 7], [116, -1, 1.5]], [[136, 18, 6], [139, -2, 1.5]]];
  const tail: [number, number, number][] = [[36, 78, 8], [8, 98, 13], [-14, 124, 9], [-24, 140, 1]], stream: [number, number, number][] = [[36, 76, 8], [4, 72, 13], [-26, 80, 9], [-42, 92, 1]];
  const coat = (hair: boolean) => `${hair ? `<path d="${fur}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` : ""}<path d="${at.slice(0, hair ? 11 : 7).map(([x, y], i) => { const k = 3.5 + (i % 3) * 1.8; return `M${x} ${y - k}V${y + k * 1.2}M${x - k * 0.7} ${y}H${x + k * 0.7}`; }).join("")}" stroke="#f3c46a" stroke-width="1.8" stroke-linecap="round"/><ellipse class="eye" cx="137" cy="28" rx="3.6" ry="2.8" fill="#fff6dc"/>`;
  const stand = beast([...body, [[112, 84, 9], [113, 112, 5], [114, 136, 4], [121, 138, 3.5]], [[98, 86, 8], [95, 112, 5], [93, 136, 4], [99, 138, 3]], [[44, 86, 13], [34, 108, 6], [38, 136, 4], [45, 138, 3.5]], [[56, 86, 10], [57, 112, 5], [55, 136, 4]], tail], "var(--fox)", INK, coat(true), 4);
  const run = gallop((p) => beast([...body, ...[[106, 84, 0, 8], [112, 82, 0.13, 9], [50, 84, 0.52, 10], [42, 84, 0.65, 12]].map(([x, y, o, w]) => leg(x, y, p + o, 27, 29, w)), stream], "var(--fox)", INK, coat(false), 4));
  return svg("-32 -8 200 154", `<g class="stand">${stand}</g><g class="run">${run}</g>`);
})();

export const dove = svg("-10 -30 140 130", beast([[[16, 54, 4], [48, 48, 12], [80, 38, 10], [94, 30, 8]], [[94, 30, 7], [112, 33, 1.5]], [[18, 54, 7], [-6, 62, 6], [-8, 60, 5]]], "#fffaf0", "var(--deep)", `<g class="wing">${beast([[[60, 42, 11], [44, 6, 13], [16, -20, 2]], [[54, 40, 9], [26, 12, 10], [-2, 4, 2]]], "#fffaf0", "var(--deep)", "", 3)}</g>${eye(95, 28, INK, 2.2)}`, 3));

/** A cross-shaped star with a breath of light round it. */
export const cross = svg("-50 -70 100 140", `<defs><radialGradient id="cross"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle r="34" fill="url(#cross)"/><path fill="#fffdf4" d="M0-66C2-14 4-6 40 0C4 6 2 14 0 66C-2 14-4 6-40 0C-4-6-2-14 0-66Z"/>`);

const BELL = "M30 50C32 34 68 34 70 50C73 86 82 104 98 120C70 132 30 132 2 120C18 104 27 86 30 50Z";
function bell(fill: string, inside: string, doodle: string, cord: number) {
  return svg(`-6 ${-cord} 112 ${cord + 150}`, `<path d="M50 ${-cord}V38" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 3"/>
    <path fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" d="M50 34C34 12 16 16 24 28C30 36 42 34 50 34C66 12 84 16 76 28C70 36 58 34 50 34C40 40 30 40 20 50M50 34C60 40 70 40 82 48M50 34C44 20 40 8 46 6C52 6 52 22 50 34"/>
    <path fill="${fill}" d="${BELL}"/><ellipse cx="50" cy="121" rx="48" ry="9" fill="${inside}"/><circle cx="50" cy="128" r="11" fill="${CREAM}"/>${doodle}
    <path fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" d="M29 52C28 88 18 104 1 120C28 134 72 134 99 120C83 104 74 88 71 52M40 128C42 142 60 142 61 128"/>`);
}
const tick = (d: string, c = INK, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flake = (x: number, y: number, r: number) => [0, 1, 2].map((i) => { const a = (i / 3) * Math.PI; return `M${n(x - Math.cos(a) * r)} ${n(y - Math.sin(a) * r)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`; }).join("");
export const bells = [
  bell("var(--tint)", "var(--deep)", tick("M31 60Q50 66 69 60M29 72Q50 78 71 72M20 104Q28 112 36 106Q44 114 52 107Q60 114 68 106Q74 112 82 103") + tick("M50 80v20M42 84l16 12M58 84l-16 12", CREAM, 3), 40),
  bell("var(--accent)", "#f3d27a", tick(flake(42, 62, 7) + flake(62, 74, 7) + flake(36, 92, 7) + flake(64, 100, 7), CREAM, 2.4) + tick("M22 108Q50 118 80 107", "#f3d27a", 4), 92),
  bell("#e9b949", "var(--accent)", `<path fill="${CREAM}" d="${cut(44, 64, 7, 0)}${cut(60, 84, 8, 1)}${cut(36, 98, 6, 2)}"/>` + tick("M24 110q6-10 12 0q6-10 12 0q6-10 12 0q6-10 12 0", CREAM, 3), 16),
];

/** A wandering root-line that frames the picture, with glints caught in it. */
export const thread = (() => {
  const walk = (o: number, reach: number) => { const a: string[] = [], b: string[] = []; for (let i = 0; i <= 130; i++) { const t = i / 130, along = 8 + t * reach + Math.sin(t * 31 + o) * 13, off = 20 + Math.sin(t * 13 + o) * 11 + Math.sin(t * 47 + o * 2) * 6; a.push(`${n(along)} ${n(off)}`); b.push(`${n(off)} ${n(along)}`); } return `M${a.join("L")}M${b.join("L")}`; };
  const glint = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r * 0.7} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r * 0.7} ${y}Q${x} ${y} ${x} ${y - r}Z`;
  return svg("0 0 330 330", `<g filter="url(#chalk)"><path d="${walk(0.4, 300)}" fill="none" stroke="${CREAM}" stroke-width="2.6" stroke-linejoin="round"/><path d="${walk(2.6, 190)}" fill="none" stroke="${CREAM}" stroke-width="1.3" stroke-linejoin="round"/></g><path fill="#fffdf4" d="${glint(62, 62, 17)}${glint(190, 44, 11)}${glint(44, 214, 12)}"/>`);
})();

/** Frosted cow parsley, scratched in chalk. */
export const parsley = (() => {
  const r = seeded(57);
  let stems = "", seeds = "", leaves = "";
  const head = (x: number, y: number, size: number, lean: number) => {
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + lean + ((i / 14) - 0.5) * 2.5, d = size * (0.8 + r() * 0.3), ex = x + Math.cos(a) * d, ey = y + Math.sin(a) * d * 0.72;
      stems += `M${n(x)} ${n(y)}Q${n(x + Math.cos(a) * d * 0.4)} ${n(y - d * 0.36)} ${n(ex)} ${n(ey)}`;
      for (let k = 0; k < 20; k++) { const q = r() * 6.3, w = r() * size * 0.17; seeds += `M${n(ex + Math.cos(q) * w)} ${n(ey + Math.sin(q) * w)}l${n(r() * 5 - 2.5)} ${n(r() * 5 - 2.5)}`; }
    }
  };
  const stalk = (x: number, y: number, x1: number, y1: number, size: number) => { stems += `M${x} ${y}Q${n(x + (x1 - x) * 0.2)} ${n((y + y1) / 2)} ${x1} ${y1}`; head(x1, y1, size, (x1 - x) / 420); };
  stalk(200, 430, 176, 120, 74); stalk(196, 330, 268, 176, 50); stalk(192, 300, 104, 206, 46); stalk(268, 430, 318, 262, 50); stalk(120, 430, 60, 306, 44); stalk(196, 380, 236, 290, 34);
  for (let i = 0; i < 26; i++) { const x = 20 + r() * 330, y = 330 + r() * 90, a = -1.6 + (r() - 0.5) * 2.2, l = 24 + r() * 26, w = l * 0.24, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; leaves += `M${n(x)} ${n(y)}Q${n((x + ex) / 2 - Math.sin(a) * w)} ${n((y + ey) / 2 + Math.cos(a) * w)} ${n(ex)} ${n(ey)}Q${n((x + ex) / 2 + Math.sin(a) * w)} ${n((y + ey) / 2 - Math.cos(a) * w)} ${n(x)} ${n(y)}`; stems += `M${n(x)} ${n(y)}L${n(ex)} ${n(ey)}`; }
  return svg("0 0 370 430", `<g filter="url(#chalk)" fill="none" stroke="var(--chalk)" stroke-linecap="round"><path d="${leaves}" fill="var(--chalk)" fill-opacity=".35" stroke-width="1"/><path d="${stems}" stroke-width="2.4"/><path d="${seeds}" stroke-width="2.2"/></g>`);
})();
