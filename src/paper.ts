// The five cards: a cover, an inside, and trimmings for the letter page, for each.
// Drawn with the same trick throughout: tapered "bones" outlined together, then filled,
// so a creature built from many limbs still reads as one brushed silhouette.
import type { Letter } from "../shared/options.ts";
import { cover as dungeonCover, crest, flourish, heart, inside as dungeonInside, svg } from "./art.ts";

export type Card = Letter["stationery"];
type P = [x: number, y: number, r: number];
const n = (v: number) => v.toFixed(1);

/** A smooth limb through points of varying thickness, round at both ends. */
function bone(p: P[]) {
  const s: P[] = [], at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 8 || (i === p.length - 2 && k === 8); k++) {
    const t = k / 8, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    s.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as P);
  }
  const l: string[] = [], r: string[] = [];
  s.forEach(([x, y, w], i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / len) * Math.max(0.4, w), ny = ((b[0] - a[0]) / len) * Math.max(0.4, w);
    l.push(`${n(x + nx)} ${n(y + ny)}`); r.unshift(`${n(x - nx)} ${n(y - ny)}`);
  });
  const [e, f] = [Math.max(0.4, s.at(-1)![2]), Math.max(0.4, s[0][2])];
  return `M${l.join("L")}A${n(e)} ${n(e)} 0 0 0 ${r[0]}L${r.join("L")}A${n(f)} ${n(f)} 0 0 0 ${l[0]}Z`;
}

const beast = (bones: P[][], fill: string, line: string, over = "", w = 5) => {
  const d = bones.map((b) => `<path d="${bone(b)}"/>`).join("");
  return `<g stroke="${line}" stroke-width="${w}" stroke-linejoin="round" fill="${line}">${d}</g><g fill="${fill}">${d}</g>${over}`;
};
const patch = (p: P[], fill: string) => `<path d="${bone(p)}" fill="${fill}"/>`;
const eye = (x: number, y: number, c: string, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const put = (x: number, y: number, k: number, art: string, turn = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${k})">${art}</g>`;
const flip = (w: number, art: string) => `<g transform="translate(${w} 0) scale(-1 1)">${art}</g>`;
const both = (w: number, art: string) => art + flip(w, art);
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wash = (id: string, stops: [number, string][]) => `<defs><linearGradient id="${id}" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs><rect width="400" height="560" fill="url(#${id})"/>`;

// ---------- the great chase ----------

const RUST = "#c4512f";
const horse = beast([
  [[62, 78, 23], [104, 80, 21], [146, 70, 24]], [[146, 64, 22], [172, 34, 13], [184, 22, 10]], [[180, 24, 11], [204, 36, 8], [216, 44, 6]], [[176, 20, 5], [170, 4, 2]],
  [[58, 84, 18], [26, 110, 9], [-18, 142, 4]], [[72, 88, 15], [44, 122, 8], [6, 156, 4]], [[148, 82, 14], [190, 106, 7], [232, 112, 4]], [[142, 86, 13], [180, 122, 7], [222, 136, 4]], [[48, 70, 8], [14, 74, 7], [-22, 96, 2]],
], "#fbf6ec", RUST, patch([[66, 78, 19], [96, 80, 16]], "#dcc7ac") + patch([[56, 88, 13], [26, 111, 6], [-14, 139, 2]], "#dcc7ac") + eye(196, 32, RUST));
const giraffe = beast([
  [[58, 100, 21], [100, 98, 20], [130, 90, 21]], [[132, 86, 18], [166, 34, 11], [190, -34, 8]], [[188, -36, 9], [212, -28, 7], [224, -22, 6]], [[190, -42, 3], [188, -56, 3]], [[182, -40, 4], [168, -46, 2]],
  [[54, 106, 14], [22, 134, 7], [-16, 158, 4]], [[136, 100, 12], [176, 122, 6], [214, 128, 4]], [[44, 92, 4], [14, 96, 3], [4, 108, 4]],
], "#f0dfb4", RUST, [[72, 94], [92, 106], [100, 88], [120, 98], [138, 74], [150, 56], [162, 38], [170, 14], [180, -8]].map(([x, y]) => patch([[x - 4, y + 3, 5], [x + 4, y - 3, 6]], "#cda878")).join("") + eye(206, -34, RUST));
const cow = beast([
  [[40, 74, 25], [92, 76, 25], [140, 72, 25]], [[146, 66, 20], [172, 52, 16]], [[172, 50, 16], [190, 62, 12], [196, 66, 11]], [[166, 36, 5], [152, 26, 3]], [[178, 34, 4], [184, 20, 2]],
  [[40, 86, 15], [8, 112, 8], [-26, 130, 5]], [[52, 90, 14], [28, 122, 7], [-4, 144, 5]], [[140, 86, 14], [180, 108, 8], [214, 112, 5]], [[22, 66, 4], [-10, 58, 3], [-30, 74, 5]],
], "#f6b6b9", RUST, patch([[66, 90, 11], [104, 92, 12]], "#fbf6ec") + patch([[186, 62, 9], [196, 67, 8]], "#fbdcd8") + eye(180, 48, RUST));
const dog = beast([
  [[44, 60, 18], [80, 62, 16], [116, 56, 20]], [[120, 50, 17], [138, 34, 14]], [[136, 34, 14], [156, 42, 8], [164, 45, 5]], [[130, 24, 6], [126, 8, 2]],
  [[42, 68, 13], [16, 88, 6], [-14, 100, 4]], [[52, 70, 11], [32, 94, 6], [6, 112, 4]], [[118, 66, 11], [150, 82, 6], [182, 84, 4]], [[34, 50, 9], [14, 30, 10], [30, 18, 5]],
], "#f0aa86", RUST, patch([[74, 72, 5], [118, 68, 9]], "#fbf6ec") + eye(146, 34, RUST));
const cat = (fill: string) => beast([
  [[44, 56, 14], [82, 58, 12], [116, 50, 14]], [[122, 44, 13], [136, 38, 13], [142, 40, 10]], [[130, 28, 5], [130, 18, 2]], [[142, 28, 5], [147, 19, 2]],
  [[42, 62, 10], [20, 82, 5], [-6, 96, 4]], [[50, 64, 9], [34, 86, 5], [14, 104, 4]], [[116, 58, 8], [146, 72, 5], [174, 74, 4]], [[34, 50, 5], [2, 48, 4], [-32, 34, 4]],
], fill, RUST, eye(142, 38, RUST));
const hare = (fill: string, ink = RUST) => beast([
  [[32, 44, 18], [62, 44, 15], [88, 38, 13]], [[92, 34, 12], [108, 30, 11], [114, 33, 8]], [[98, 24, 5], [80, 6, 6], [66, 0, 3]], [[104, 21, 5], [92, 0, 6], [82, -8, 3]],
  [[28, 52, 13], [4, 66, 6], [-18, 68, 4]], [[88, 46, 7], [112, 58, 5], [128, 58, 4]], [[14, 36, 8], [12, 35, 8]],
], fill, ink, eye(110, 28, ink));
const stoat = beast([
  [[14, 26, 7], [50, 20, 9], [92, 24, 9], [124, 16, 9]], [[124, 16, 9], [140, 18, 5]], [[120, 8, 3], [118, 3, 2]], [[14, 28, 5], [-10, 40, 3]], [[30, 28, 5], [12, 46, 3]], [[104, 28, 5], [130, 38, 3]], [[12, 22, 5], [-24, 10, 3]],
], "#fbf6ec", RUST, eye(132, 14, RUST));
const snake = (fill: string) => { const b: P[] = [[0, 60, 1], [40, 46, 5], [78, 52, 7], [98, 30, 7], [78, 14, 7], [60, 34, 7], [84, 58, 7], [130, 34, 6], [170, 20, 6], [196, 32, 6]]; return beast([b], fill, RUST, eye(194, 29, RUST)); };
const gull = beast([[[20, 44, 2], [54, 40, 10], [88, 34, 8], [106, 30, 2]], [[56, 38, 10], [44, 10, 9], [22, -14, 1]], [[62, 42, 9], [58, 68, 7], [42, 88, 1]], [[24, 44, 5], [4, 50, 3]]], "#fbf6ec", RUST, eye(92, 31, RUST));

const YELLOW: [number, string][] = [[0, "#f1dd90"], [0.5, "#f8eab4"], [1, "#eed98a"]];
const brush = [[20, 70, 130], [260, 40, 120], [230, 300, 150], [30, 380, 110], [280, 470, 100]].map(([x, y, w]) => `<path d="M${x} ${y}h${w}v22h-${w * 0.8}v18h-${w * 0.2}Z" fill="#e6cf78" opacity=".45"/>`).join("");
const stampede = {
  cover: () => svg("0 0 400 560", wash("chase", YELLOW) + brush + put(24, 62, 0.62, gull, -8) + put(286, 56, 0.42, gull) + put(120, 134, 0.98, giraffe) + put(-46, 168, 0.95, cow) + put(296, 172, 0.72, hare("#efb02c")) + put(120, 214, 0.98, horse) + put(8, 144, 0.5, hare("#efb02c"))
    + put(262, 330, 0.72, dog) + put(-30, 318, 0.88, dog) + put(176, 372, 0.78, cat("#a9bbe6")) + put(296, 408, 0.62, hare("#efb02c")) + put(20, 418, 0.72, cat("#b3ad58")) + put(158, 336, 0.6, hare("#efb02c")) + put(270, 268, 0.7, stoat) + put(120, 462, 1.1, snake("#fbf6ec")) + put(-36, 484, 0.8, cat("#fbf6ec")) + put(322, 494, 0.55, hare("#f6b6b9"))),
  inside: () => svg("0 0 400 560", wash("chase", YELLOW) + brush + put(30, 44, 0.7, horse) + put(220, 74, 0.72, cat("#a9bbe6")) + put(-24, 128, 0.7, hare("#efb02c")) + put(270, 24, 0.5, gull) + put(230, 150, 0.8, stoat) + put(0, 372, 0.8, dog) + put(180, 384, 0.85, cow) + put(30, 478, 1, snake("#b3ad58")) + put(250, 494, 0.7, hare("#efb02c")) + put(-30, 450, 0.7, cat("#fbf6ec"))),
  top: svg("0 0 400 100", put(-14, 30, 0.42, cow) + put(76, 22, 0.44, horse) + put(180, 40, 0.42, hare("#efb02c")) + put(240, 30, 0.44, dog) + put(326, 40, 0.42, cat("#a9bbe6")) + put(214, 8, 0.28, gull)),
  bottom: svg("0 0 400 100", put(4, 36, 0.44, cat("#b3ad58")) + put(92, 34, 0.5, snake("#fbf6ec")) + put(196, 40, 0.46, stoat) + put(268, 26, 0.44, dog) + put(350, 46, 0.36, hare("#efb02c"))),
};

// ---------- winter garden ----------

const petals = (x: number, y: number, r: number, count: number, fill: string, ink: string, heartOf: string, turn = 0) => {
  let d = "";
  for (let i = 0; i < count; i++) { const a = turn + (i / count) * 360; d += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})"><path d="M0 0C${n(r * 0.3)} ${n(-r * 0.34)} ${n(r * 0.34)} ${n(-r * 0.86)} ${n(r * 0.08)} ${n(-r)}C${n(r * 0.02)} ${n(-r * 0.94)} ${n(-r * 0.05)} ${n(-r * 0.94)} ${n(-r * 0.1)} ${n(-r)}C${n(-r * 0.34)} ${n(-r * 0.84)} ${n(-r * 0.3)} ${n(-r * 0.34)} 0 0Z" fill="${fill}" stroke="${ink}" stroke-width="1.600"/><path d="M0 ${n(-r * 0.2)}V${n(-r * 0.8)}M${n(r * 0.06)} ${n(-r * 0.25)}L${n(r * 0.14)} ${n(-r * 0.68)}M${n(-r * 0.06)} ${n(-r * 0.25)}L${n(-r * 0.14)} ${n(-r * 0.68)}" stroke="${ink}" stroke-width="1" opacity=".6"/></g>`; }
  return d + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.15)}" fill="${heartOf}" stroke="${ink}" stroke-width="1.200"/>`;
};
const PLUM = "#a03a72", BLUE = "#3a6fd0", LEAF = "#4a9a3c";
const bloom = (x: number, y: number, r: number) => petals(x, y, r, 9, "#f8b9d2", "#d15a92", "#8fb8f0") + line(`M${x} ${y}q${n(r * 0.2)} ${n(-r * 0.7)} ${n(r * 0.6)} ${n(-r * 1.05)}M${x} ${y}q${n(-r * 0.1)} ${n(-r * 0.7)} ${n(-r * 0.2)} ${n(-r * 1.15)}`, PLUM, 2);
const daisy = (x: number, y: number, r: number, stem = 0) => (stem ? line(`M${x} ${y}q4 ${stem / 2} 0 ${stem}M${x} ${y + stem * 0.6}q-10-2-12-10M${x} ${y + stem * 0.7}q10-2 12-10`, LEAF, 2) : "") + petals(x, y, r, 8, "#bcd8f8", BLUE, "#f4d95a");
const feathers = (x: number, y: number, from: number, to: number, len: number, count: number, fill: string, ink: string) => {
  let d = "";
  for (const [k, step] of [[1, 1], [0.62, 1.3]]) for (let i = 0; i < count; i += step) { const a = from + ((to - from) * i) / (count - 1), l = len * k * (1 - i / count * 0.42), sx = x + (i / count) * -14; d += `<path d="${bone([[sx, y, 5], [sx + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55 - 10, 7], [sx + Math.cos(a) * l, y + Math.sin(a) * l, 2.5]])}" fill="${fill}" stroke="${ink}" stroke-width="1.600"/>`; }
  return d;
};
/** 240 x 170, wings open. */
const swan = both(240, feathers(104, 88, -2.85, -4.0, 104, 9, "#eef0fb", BLUE))
  + beast([[[120, 112, 24], [116, 134, 17]], [[124, 98, 12], [136, 62, 8], [120, 34, 7], [134, 14, 8]], [[134, 14, 8], [158, 20, 3]], [[112, 140, 10], [84, 158, 3]], [[118, 144, 8], [104, 166, 3]]], "#eef0fb", BLUE, line("M108 118q8 8 18 6M106 128q8 8 18 6M112 108q8 6 16 4", BLUE, 1.4) + eye(138, 12, BLUE), 3)
  + line("M122 148V164l-8 6M122 164l8 6", BLUE, 3);
const wingShape = "M0 0C16-46 52-84 86-96C88-66 74-34 84-18C58-10 26-6 0 6ZM0 6C28 2 54 10 62 26C50 34 58 52 44 70C34 88 30 74 24 60C12 44 4 28 0 14Z";
const butterfly = `<g fill="#fbe3dc" stroke="#d9532c" stroke-width="2.400" stroke-linejoin="round"><path d="${wingShape}"/><path transform="scale(-1 1)" d="${wingShape}"/></g>${[1, -1].map((s) => `<g transform="scale(${s} 1)">${line("M6-4C24-40 48-66 78-84M10-2C34-24 54-34 74-44M6 12C26 14 38 26 42 46", "#d9532c", 1.4)}<circle cx="38" cy="32" r="3.500" fill="#d9532c"/></g>`).join("")}${beast([[[0, -14, 4], [0, 10, 5], [0, 46, 1.5]]], "#bcd0f8", BLUE, "", 2.5)}${line("M-1-16C-6-30-16-40-24-44M1-16C6-30 16-40 24-44", "#d9532c", 1.8)}`;
const berry = `<path d="M0 8C-18 2-20 18-14 28C-8 40-2 44 0 46C2 44 8 40 14 28C20 18 18 2 0 8Z" fill="#f59a96" stroke="#c22f3c" stroke-width="2.200"/><path d="M-8 18v3M0 16v3M8 18v3M-5 27v3M5 27v3M0 35v3" stroke="#c22f3c" stroke-width="2" stroke-linecap="round"/>${line("M0-14V8M-12 4L0 9L12 4M-7 13L0 8L7 13", LEAF, 3)}`;
const drops = [0, 1, 2, 3].map((i) => `<path d="M0 ${i * 26}C8 ${i * 26 + 12} 7 ${i * 26 + 22} 0 ${i * 26 + 23}C-7 ${i * 26 + 22}-8 ${i * 26 + 12} 0 ${i * 26}Z" fill="#dfe6f4" stroke="#3b4d86" stroke-width="2"/>`).join("");
const spark = (x: number, y: number, r: number, c: string) => `<path d="M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r * 0.7} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r * 0.7} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z" fill="${c}"/>`;
const dabs = (y0: number, y1: number, count: number) => { let d = ""; for (let i = 0; i < count; i++) { const x = (i * 137) % 400, y = y0 + ((i * 53) % (y1 - y0)); d += `<path d="${bone([[x, y, 5], [x + 18, y - 3, 7], [x + 36, y + 2, 4]])}" fill="#6fa3e6" opacity=".7"/>`; } return d; };
const meadow = wash("garden", [[0, "#a4caea"], [0.3, "#cfe2ea"], [0.55, "#f2efc0"], [0.74, "#f4efcf"], [1, "#f8ecec"]]);
const path = `<path d="M130 330H270L400 470V560H0V470Z" fill="#e6a6cf"/><path d="M0 500H400V560H0Z" fill="#f3cfe2" opacity=".7"/>`;
const vine = line("M66 116C34 150 16 196 34 226C54 256 60 200 60 180C62 150 82 166 82 186C84 214 104 168 146 178", "#3f8a35", 4.5) + line("M82 186C84 214 104 168 146 178", "#1f3a22", 3.5) + line("M74 268C98 296 84 320 62 326C40 332 48 352 66 346C82 342 88 366 96 374", BLUE, 3.5);
const garden = {
  cover: () => svg("0 0 400 560", meadow + dabs(14, 160, 16) + path + both(400, vine + bloom(78, 96, 52) + daisy(72, 256, 30) + put(40, 214, 1, line("M0-18V24", "#8fb8e8", 1.5)) + spark(40, 196, 18, BLUE) + put(40, 238, 0.9, drops) + daisy(20, 372, 14, 26) + daisy(56, 420, 20, 34) + daisy(98, 388, 12, 22) + daisy(18, 470, 13, 24))
    + put(86, 14, 0.95, swan) + put(200, 190, 0.8, berry)
    + `<rect x="130" y="238" width="140" height="140" fill="#7c2458"/><path d="M130 312C176 296 220 318 270 300V378H130Z" fill="#e9d77e"/>` + put(138, 280, 0.98, hare("#fdf6f4", PLUM), -8) + put(200, 442, 0.62, butterfly)),
  inside: () => svg("0 0 400 560", meadow + dabs(14, 160, 14) + `<path d="M0 470C120 440 280 440 400 470V560H0Z" fill="#e6a6cf"/>` + both(400, vine + bloom(78, 96, 56) + daisy(70, 262, 32) + daisy(30, 420, 24, 40) + daisy(84, 456, 18, 34)) + put(86, 10, 0.95, swan) + put(200, 448, 0.6, butterfly)),
  tl: svg("0 0 200 200", line("M74 74C40 100 22 140 36 164C52 186 56 146 66 130C78 114 88 142 112 118", "#3f8a35", 5) + bloom(78, 68, 52) + daisy(150, 40, 20)),
  bl: svg("0 0 200 200", daisy(40, 96, 30, 70) + daisy(92, 130, 24, 46) + daisy(140, 156, 16, 30) + daisy(18, 150, 15, 36)),
  top: svg("0 0 240 172", swan), bottom: svg("-90 -100 180 190", butterfly),
};

// ---------- cat court ----------

const WINE = "#8c1f3f";
const flame = `<path d="M0 0C-26-4-28-30-14-44C-14-34-8-34-6-42C-6-58 0-66 4-76C10-64 8-54 14-44C18-48 18-54 17-58C30-42 28-4 0 0Z" fill="#f08a34" stroke="#b83a1e" stroke-width="2"/><path d="M0-4C-12-8-10-22-2-32C2-26 6-28 7-36C14-24 14-6 0-4Z" fill="#f8c95a"/>`;
/** Lace doily around a heart; drawn 300 wide around 0,0. */
const laceHeart = (() => {
  let lace = "", rays = "";
  const at = (t: number, k: number): [number, number] => [k * 7.6 * 16 * Math.sin(t) ** 3 / 1.02, -k * 7.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  for (let i = 0; i < 44; i++) { const t = (i / 44) * Math.PI * 2, [x, y] = at(t, 1.06), [a, b] = at(t, 1.24), [c, d] = at(t, 1.31); lace += `<circle cx="${n(x)}" cy="${n(y)}" r="13" fill="#fffaf4" stroke="${WINE}" stroke-width="1.800"/><circle cx="${n(x * 1.03)}" cy="${n(y * 1.03)}" r="3" fill="${WINE}"/>`; if (i % 2) rays += `M${n(a)} ${n(b)}L${n(c)} ${n(d)}`; }
  let d = "";
  for (let i = 0; i <= 90; i++) { const [x, y] = at((i / 90) * Math.PI * 2, 1); d += `${i ? "L" : "M"}${n(x)} ${n(y)}`; }
  return line(rays, "#f08a34", 4) + lace + `<path d="${d}Z" fill="#f7bfc8" stroke="${WINE}" stroke-width="7" stroke-linejoin="round"/>`;
})();
const swag = (x: number, w: number, y: number) => { let d = `M${x} ${y}Q${x + w / 2} ${y + 46} ${x + w} ${y}Q${x + w / 2} ${y + 22} ${x} ${y}Z`, dots = ""; for (let i = 1; i < 8; i++) { const u = i / 8, py = y + 4 * u * (1 - u) * 24; dots += `<circle cx="${n(x + u * w)}" cy="${n(py)}" r="4.500"/>`; } return `<g fill="#fbe7ea" stroke="${WINE}" stroke-width="1.800">${dots}<path d="${d}"/></g>${line(`M${x} ${y}v-16`, WINE, 2)}${heart(x, y - 20, 0.6).replace("<path", `<path fill="${WINE}"`)}`; };
const dove = beast([[[16, 58, 5], [44, 50, 13], [70, 40, 11], [80, 30, 9]], [[80, 30, 9], [98, 32, 2]], [[18, 60, 8], [-8, 72, 5]], [[52, 46, 11], [40, 14, 12], [14, -8, 3]]], "#f0b45c", WINE, line("M24 2l14 16M30-2l14 18M-2 66l14-4M0 72l14-6M44 54q8 4 14 0M54 48q8 4 14-2", WINE, 1.5) + eye(82, 27, WINE), 3.4);
const bunny = beast([[[40, 104, 27], [40, 78, 21], [46, 60, 15]], [[50, 48, 17], [58, 50, 15]], [[44, 38, 6], [36, 12, 7], [34, -4, 3]], [[54, 36, 6], [54, 10, 7], [56, -6, 3]], [[50, 84, 7], [70, 88, 5]], [[36, 128, 8], [66, 130, 7]], [[12, 118, 11], [11, 117, 11]]], "#b0929a", WINE, line("M54 48q4-4 8 0M64 56l5-2M34 92l4 8M28 104l4 8M42 100l4 8M36 74l4 7", WINE, 1.8) + `<circle cx="54" cy="56" r="4" fill="#f0a3ac"/>`, 3.4);
const sitter = (fill: string, tail: P[]) => beast([
  tail, [[60, 172, 36], [60, 128, 30], [60, 96, 20]], [[42, 178, 9], [40, 200, 9]], [[74, 178, 9], [76, 200, 9]], [[48, 56, 29], [72, 56, 29]], [[34, 34, 10], [28, 12, 3]], [[86, 34, 10], [92, 12, 3]],
], fill, WINE, line("M36 140l3 9M32 158l3 9M84 140l-3 9M88 158l-3 9M46 164l2 8M72 164l-2 8M52 180l1 8M34 196h12M70 196h12M22 62l-20-4M22 68l-20 4M98 62l20-4M98 68l20 4", WINE, 1.8)
  + `<ellipse cx="46" cy="56" rx="4" ry="5.500" fill="#2a1420"/><ellipse cx="74" cy="56" rx="4" ry="5.500" fill="#2a1420"/><path d="M56 66h8l-4 5z" fill="#d9707e"/>${line("M60 71q-5 6-9 2M60 71q5 6 9 2", WINE, 1.8)}`, 4);
const STEEL = "#cfd3e4";
const knight = sitter("#ee9b4e", [[80, 192, 9], [30, 210, 9], [-16, 204, 9], [-30, 184, 8]])
  + `<g fill="${STEEL}" stroke="${WINE}" stroke-width="2.400" stroke-linejoin="round"><path d="M18 44C20 6 100 6 102 44C88 36 72 36 66 38V62H54V38C46 36 32 36 18 44Z"/><path d="M60 8V-8"/><path d="M34 88C50 98 70 98 86 88L94 118C88 146 74 158 60 166C46 158 32 146 26 118Z"/></g>${heart(60, 122, 1.4).replace("<path", `<path fill="#d9707e" stroke="${WINE}" stroke-width="1.400"`)}
  <g stroke="${WINE}" stroke-width="2.400" stroke-linejoin="round"><path d="M100 134L22 204L12 208L17 198L92 126Z" fill="#e6e9f4"/><path d="M84 118L108 142" stroke-width="7"/><path d="M84 118L108 142" stroke="#f0b45c" stroke-width="3.500"/><circle cx="108" cy="122" r="6" fill="#f0b45c"/></g>`;
const princess = sitter("#8d86a0", [[40, 192, 9], [90, 210, 9], [136, 204, 9], [150, 184, 8]])
  + `<g stroke="${WINE}" stroke-width="2.400" stroke-linejoin="round"><path d="M62-62C88-60 78-30 98-22C116-12 100 14 112 34C94 22 98 4 88-6C76-18 84-40 62-62Z" fill="#fbdfe6"/><path d="M28 34C46 24 76 24 92 34L62-64Z" fill="#ee92ab"/><path d="M26 36C44 24 76 24 94 36C76 32 44 32 26 36Z" fill="#fffaf4"/></g>${line("M42 12q18-8 36 0M50-14q10-5 22 0", "#fffaf4", 3)}${heart(60, 0, 0.7).replace("<path", '<path fill="#fffaf4"')}
  <g fill="#fffaf4" stroke="${WINE}" stroke-width="1.800">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${36 + i * 9.600}" cy="${n(90 + Math.sin((i / 5) * Math.PI) * 6)}" r="6"/>`).join("")}</g>`;
const bow = `<g fill="#f7bfc8" stroke="${WINE}" stroke-width="2.200" stroke-linejoin="round"><path d="M-4 4C-30 24-40 40-52 44L-40 26C-28 22-14 10 0 0ZM4 4C30 24 40 40 52 44L40 26C28 22 14 10 0 0Z"/><path d="M0 0C-24-34-64-30-60-6C-56 14-22 12 0 0ZM0 0C24-34 64-30 60-6C56 14 22 12 0 0Z"/><path d="M0 0C-20-18-46-18-44-5C-42 5-18 6 0 0ZM0 0C20-18 46-18 44-5C42 5 18 6 0 0Z" fill="#fbeff0"/><circle r="7"/></g>`;
const curl = line("M10 0C-14 6-14 34 6 32C20 30 16 12 4 18M10 0C40 18 34 48 14 60M14 60c-10 6-6 18 4 14", WINE, 3.4);
const court = {
  cover: () => svg("0 0 400 560", `<rect width="400" height="560" fill="#f8f1dc"/>` + [70, 135, 200, 265].map((x) => swag(x, 65, 44)).join("") + both(400, put(6, 28, 0.78, dove) + put(20, 120, 1, curl) + put(34, 232, 0.9, `${flame}<g fill="${WINE}">${heart(0, 14, 2)}</g>`) + put(10, 412, 0.86, bunny))
    + put(200, 262, 1.02, laceHeart) + put(200, 226, 1.1, flame) + put(82, 212, 0.98, knight) + put(202, 212, 0.98, princess) + line("M72 490C120 520 150 466 200 476C250 466 280 520 328 490", WINE, 9) + line("M72 490C120 520 150 466 200 476C250 466 280 520 328 490", "#f7bfc8", 5)),
  inside: () => svg("0 0 400 560", `<rect width="400" height="560" fill="#f8f1dc"/>` + [70, 135, 200, 265].map((x) => swag(x, 65, 44)).join("") + both(400, put(6, 28, 0.78, dove) + put(18, 400, 0.9, bunny)) + put(200, 270, 1.12, laceHeart) + put(200, 216, 1, flame) + put(200, 480, 0.9, bow)),
  tl: svg("0 0 200 200", swag(92, 58, 36) + swag(150, 58, 36) + put(6, 18, 0.95, dove) + put(18, 116, 1, curl)),
  bl: svg("0 0 200 200", line("M70 168C110 196 150 150 204 176", WINE, 9) + line("M70 168C110 196 150 150 204 176", "#f7bfc8", 5) + put(4, 66, 0.92, bunny)),
  top: svg("-50 -78 100 120", `${flame}<g fill="${WINE}">${heart(0, 14, 3)}</g>`), bottom: svg("-68 -40 136 92", bow),
};

// ---------- night bloom ----------

const PALE = "#e4ecc4";
const stalk = (p: P[]) => `<path d="${bone(p)}" fill="${PALE}"/>`;
const bluebell = (x: number, y: number, k: number, turn = 0) => put(x, y, k, `<g stroke="#f4fbff" stroke-width="1.500"><path d="M0 0C-10-40-52-40-54-8C-54 22-18 30 0 8Z" fill="#7cc4ea"/><path d="M0 0C10-40 52-40 54-8C54 22 18 30 0 8Z" fill="#7cc4ea"/><path d="M0 2C-18 8-18 34 0 40C18 34 18 8 0 2Z" fill="#dcdcf6"/></g>${line("M-4 22C-6 40-14 48-12 62M1 24C2 44-2 54 1 70M6 22C8 38 14 46 14 58", "#e8b84c", 3)}${eye(-12, 63, "#f6d978", 4)}${eye(1, 71, "#f6d978", 4)}${eye(14, 59, "#f6d978", 4)}`, turn);
const mothbell = (x: number, y: number, k: number) => put(x, y, k, `<path d="M0 0C-34-8-44-44-26-54C-12-50-4-30 0-14C2-38 18-58 34-52C44-30 24-4 0 0Z" fill="#a8dcf4" stroke="#f4fbff" stroke-width="1.500"/>${line("M4 0C24-6 40 2 54-6M4 3C24 4 36 12 52 6", "#f0dc90", 2.4)}`);
const dusk = wash("dusk", [[0, "#1f55a4"], [0.35, "#4a7fcb"], [0.68, "#a9bfe8"], [0.8, "#fbe9c4"], [0.89, "#e09a62"], [0.94, "#7a4a44"], [1, "#33283a"]]);
const stars = [[40, 60], [352, 48], [84, 26], [310, 104], [24, 190], [376, 210], [140, 60], [262, 34]].map(([x, y], i) => spark(x, y, 5 + (i % 3) * 3, "#fdf3cc")).join("");
const vineEdge = both(400, stalk([[200, 478, 9], [120, 400, 7], [50, 250, 5.5], [64, 146, 4.5], [150, 126, 1]]) + stalk([[200, 440, 5], [140, 372, 4], [92, 360, 4], [104, 402, 3.5], [134, 432, 2.5]]));
const heartVine = vineEdge + both(400, stalk([[200, 440, 6], [150, 340, 5], [112, 240, 4.5], [118, 210, 5]]) + stalk([[121, 262, 4], [98, 240, 1]]));
const night = {
  cover: () => svg("0 0 400 560", dusk + stars + spark(200, 84, 34, "#fdf0bd") + heartVine + stalk([[200, 440, 5], [178, 330, 4], [214, 250, 4], [186, 196, 4], [172, 214, 2.5], [184, 222, 1]]) + stalk([[196, 270, 4], [226, 214, 3], [258, 178, 1]]) + both(400, mothbell(114, 208, 0.86) + bluebell(136, 434, 0.4, 16)) + bluebell(200, 312, 1.1)),
  inside: () => svg("0 0 400 560", dusk + stars + spark(200, 76, 30, "#fdf0bd") + vineEdge + both(400, bluebell(136, 434, 0.4, 16)) + bluebell(200, 384, 0.8)),
  tl: svg("0 0 200 200", stalk([[16, 204, 7], [14, 110, 6], [52, 34, 5], [126, 20, 4], [150, 46, 3], [128, 56, 1]]) + stalk([[15, 130, 5], [48, 104, 4], [70, 90, 4]]) + mothbell(70, 92, 0.7) + spark(170, 76, 8, "#fdf0bd")),
  bl: svg("0 0 200 200", stalk([[16, -4, 7], [18, 90, 6], [60, 160, 5], [140, 178, 4], [176, 154, 2]]) + bluebell(78, 118, 0.56, 14)),
  top: svg("-30 -40 60 80", spark(0, 0, 36, "#fdf0bd")), bottom: svg("-60 -42 120 120", bluebell(0, 0, 1)),
};

// ---------- dungeon door ----------

const upsideDown = (art: string, h: number) => art.replace(/(<svg[^>]*>)/, `$1<g transform="translate(0 ${h}) scale(1 -1)">`).replace("</svg>", "</g></svg>");
const dungeon = { cover: dungeonCover, inside: dungeonInside, tl: flourish, bl: upsideDown(flourish, 200), top: crest, bottom: upsideDown(crest, 110) };

type Design = { cover: () => string; inside: () => string; tl?: string; bl?: string; top: string; bottom: string };
export const CARDS: Record<Card, Design> = { stampede, garden, court, night, dungeon };
export const designOf = (id: Card) => CARDS[id] ?? dungeon;

const alone = (box: string, art: string) => svg(box, art);
/** Who jumps out along with each card. */
export const castOf = (id: Card): string[] => ({
  stampede: [alone("-34 -64 278 236", horse), alone("-30 -4 170 80", hare("#efb02c")), alone("-34 -64 278 236", giraffe), alone("-40 10 222 104", cat("#a9bbe6")), alone("-34 10 252 142", cow), alone("0 -20 120 116", gull), alone("-20 0 210 120", dog)],
  garden: [alone("0 0 240 172", swan), alone("-90 -100 180 190", butterfly), alone("-30 -14 170 94", hare("#fdf6f4", PLUM)), alone("-90 -100 180 190", butterfly), alone("0 0 100 100", daisy(50, 50, 46)), alone("0 0 120 120", bloom(60, 66, 52))],
  court: [alone("-14 -14 116 96", dove), alone("0 -12 84 154", bunny), alone("-68 -40 136 92", bow), alone("-14 -14 116 96", dove), alone("-50 -78 100 120", `${flame}<g fill="${WINE}">${heart(0, 14, 3)}</g>`), alone("0 -12 84 154", bunny)],
  night: [alone("-30 -40 60 80", spark(0, 0, 36, "#fdf0bd")), alone("-60 -42 120 120", bluebell(0, 0, 1)), alone("-50 -60 110 76", mothbell(0, 0, 1)), alone("-30 -40 60 80", spark(0, 0, 36, "#fdf0bd")), alone("-60 -42 120 120", bluebell(0, 0, 1))],
  dungeon: [crest, alone("-14 -14 116 96", dove), crest, alone("-30 -14 170 94", hare("#e61e8c")), crest],
} as Record<string, string[]>)[id] ?? [crest, crest];
