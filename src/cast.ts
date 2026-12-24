// The little cast that lives in the painting, and the chalk drawn round its edges.
import { bone, burst, gallop, INK, leg, stag, svg } from "./art.ts";

type Pt = [number, number, number];
import { beast, eye } from "./paper.ts";

const n = (v: number) => v.toFixed(1);
const CREAM = "#f6ecd6";
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const cross4 = (x: number, y: number, r: number) => { const q = r * 0.16; return `M${n(x)} ${n(y - r)}L${n(x + q)} ${n(y - q)}L${n(x + r)} ${n(y)}L${n(x + q)} ${n(y + q)}L${n(x)} ${n(y + r)}L${n(x - q)} ${n(y + q)}L${n(x - r)} ${n(y)}L${n(x - q)} ${n(y - q)}Z`; };
const cut = (x: number, y: number, r: number, turn: number) => { let d = ""; for (let i = 0; i < 12; i++) { const a = turn + (i / 12) * Math.PI * 2, k = i % 2 ? r * 0.38 : r * (0.86 + ((i * 7) % 5) * 0.06); d += `${i ? "L" : "M"}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; } return `${d}Z`; };

/** Santa on his rounds: a scrolled red sleigh with a lantern at the back, and eight reindeer climbing away in pairs. */
export const sleigh = (() => {
  const GOLD = "#f0bd4a", r = seeded(77), line = (d: string, c: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const fluff = (...of: Parameters<typeof pelt>) => { const [coat, hair] = pelt(...of); return `<path fill="#fbfaf5" d="${coat}"/>${line(hair, "#a9b6cc", 1.1)}`; };
  const embroider = (at: number[][]) => at.map(([x, y, d]) => line(burst(x, y, d, 8), "#f3f7ff", 1.5) + line(burst(x, y, d * 0.55, 4), "#7fb4ff", 1.7) + `<circle cx="${x}" cy="${y}" r="${n(d * 0.2)}" fill="${GOLD}"/>`).join("");
  // A gilded star with one bright and one shaded face to every point.
  const staffStar = (x: number, y: number, d: number) => { let lit = "", dark = ""; const at = (a: number, q: number) => `${n(x + Math.sin(a) * q)} ${n(y - Math.cos(a) * q)}`; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? d * 0.68 : d; lit += `M${n(x)} ${n(y)}L${at(a - 0.39, d * 0.36)}L${at(a, q)}Z`; dark += `M${n(x)} ${n(y)}L${at(a, q)}L${at(a + 0.39, d * 0.36)}Z`; } return `<path fill="#ffe9a6" d="${lit}"/><path fill="#c08a26" d="${dark}"/>`; };
  const sled = `<circle cx="-10" cy="62" r="46" fill="url(#lamp)"/>${line("M18 44C6 34-8 36-10 48", "#2a1a24", 3)}<path fill="#2a1a24" d="M-19 52L-10 44L-1 52V76H-19Z"/><path fill="#ffe58a" d="M-15 55H-5V72H-15Z"/>
    <path fill="url(#sack)" d="M24 84C0 48 12 16 38 12L33-1Q45 6 58-2L53 11C78 20 84 60 70 92Z"/>${line("M36 12Q45 17 55 11", GOLD, 3.4)}${line("M30 30Q20 50 28 72M56 26Q64 46 60 66", "#4a3a1c", 1.8)}<path fill="#f6ecd6" d="${[[42, 28], [28, 44], [48, 48], [34, 64], [58, 62]].map(([x, q]) => cut(x, q, 5, x)).join("")}"/>
    <g class="sway"><path d="M149 98L175-34" stroke="#8a6424" stroke-width="5.5" stroke-linecap="round"/><path d="M148 98L174-34" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/><circle cx="173" cy="-14" r="5" fill="${GOLD}"/><circle cx="170" cy="8" r="4" fill="${GOLD}"/>
      <circle cx="177" cy="-52" r="34" fill="url(#lamp)"/>${staffStar(177, -52, 21)}
      ${gallop((q) => { const w = q * Math.PI * 2, y = (k: number, a: number) => Math.sin(w - k) * a; return ([["#c3261f", 0, 0], ["#e9a23a", 7, 1.2], ["#6d4a9c", 13, 2.4]] as [string, number, number][]).map(([c, d, o]) => `<path fill="${c}" d="${bone([[172, -18 + d * 0.3, 2.4], [152, -22 + d + y(0.6 + o, 4), 2.6], [136, -26 + d + y(1.6 + o, 5), 2.2], [124 + d * 0.5, -38 + d + y(2.6 + o, 7), 0.6]])}"/>`).join(""); })}</g>
    ${fluff([[90, -10, 7], [83, 8, 8], [76, 26, 1.5]], 1, 8, 21, 0, 16)}
    <path fill="url(#robe)" d="${bone([[118, 40, 11], [142, 46, 11], [156, 34, 9]])}"/>${embroider([[136, 42, 6]])}
    <path fill="url(#robe)" d="M58 102C54 74 62 42 78 28C92 18 114 20 124 32C138 48 142 76 140 102Z"/>${line("M72 58Q64 78 66 98M132 60Q136 78 134 96", "#7a0f18", 2.4)}${embroider([[74, 76, 9], [88, 94, 6], [130, 88, 7], [68, 92, 4]])}
    <path fill="#a5161f" d="M74 32C86 20 116 20 128 34L139 56C114 68 84 68 62 57Z"/>${line("M67 51C88 60 114 60 135 50", "#23408f", 7)}<path fill="#f3f7ff" d="${[70, 80, 90, 101, 112, 122, 131].map((x, k) => { const q = [52, 55, 57, 57.5, 57, 55, 52][k]; return `M${x - 3.6} ${q}L${x} ${q - 3.4}L${x + 3.6} ${q}L${x} ${q + 3.4}Z`; }).join("")}"/>${line("M68 46C88 55 114 55 133 45", GOLD, 1.4)}
    ${fluff([[61, 59, 4], [82, 67, 5], [101, 69, 5], [120, 67, 5], [141, 57, 4]], 1, 5, 22, 0, 20)}
    ${fluff([[78, 34, 7], [88, 24, 8], [102, 22, 8], [118, 25, 8], [127, 36, 6]], 1, 5, 23, 0, 24)}
    ${fluff([[153, 44, 5], [160, 34, 6], [156, 24, 5]], 1, 4, 24, 0, 8)}<path fill="#5a3420" d="M160 24C167 18 176 21 176 29C177 37 170 42 163 40C158 36 157 29 160 24ZM163 22C160 16 166 13 170 18L172 25Z"/>
    <path fill="#eab08c" d="M90-16H113C114-12 115-9 119-5C121-2 118 0 115 0C116 3 115 6 113 9L100 14L90 8Z"/><path fill="#d2694f" opacity=".5" d="M101-3C106-6 111-4 112 0C108 4 102 3 101-3Z"/><path fill="#c98566" d="M113-9L119-4C120-1 117 0 114-1Z"/>
    ${line("M106-8Q110-10 113-8", "#2a1a24", 1.8)}${line("M107-5Q110-4 112-6", "#a86a50", 1)}${line("M102-11Q108-15 115-11", "#fbfaf5", 3.4)}
    ${gallop((q) => { const w = q * Math.PI * 2, y = (k: number, a: number) => Math.sin(w - k) * a; return fluff([[98, 2, 6], [105, 18, 13], [109, 40, 14], [112 + y(1, 2), 62, 11], [116 + y(2, 4), 84, 5], [121 + y(2.6, 6), 97, 0.6]], 1, 10, 25, w, 46) + fluff([[113, 2, 3.6], [119, 11, 4], [120 + y(1, 1.5), 24, 3], [116 + y(1.6, 2), 36, 0.6]], 1, 4, 26, w, 7); })}
    <path fill="#b41a24" d="M87-20C86-40 91-56 82-72C101-68 114-44 117-20Z"/>${line("M92-46Q99-49 107-44", "#23408f", 4)}${line("M91-41Q100-44 110-39M91-51Q97-54 103-50", GOLD, 1.4)}${embroider([[101, -31, 5]])}
    <path fill="${GOLD}" d="M84-22L85-34L91-26L95-37L101-27L108-37L111-26L118-33L118-20Z"/><g fill="#3b6fd0"><circle cx="95" cy="-25" r="2"/><circle cx="108" cy="-25" r="2"/></g>${staffStar(82, -73, 7)}
    ${fluff([[84, -14, 6.5], [94, -19, 7.5], [108, -19, 7.5], [119, -14, 6]], 1, 4, 27, 0, 22)}
    <path fill="url(#robe)" d="${bone([[78, 52, 11], [98, 82, 11.5], [126, 78, 9]])}"/>${embroider([[88, 70, 7], [108, 82, 6]])}${fluff([[126, 90, 5], [133, 78, 6.5], [128, 66, 5]], 1, 4, 28, 0, 9)}<path fill="#5a3420" d="M134 70C142 64 153 66 153 74C153 82 144 86 137 83C132 79 131 74 134 70Z"/>
    ${line("M2 148H150C184 148 194 116 172 108C158 104 150 118 162 124", "#9a6a34", 5.5)}${line("M40 146C30 134 46 128 42 116M42 146C54 136 46 128 56 118M108 146C98 134 114 128 110 116M112 146C124 136 116 128 126 116", GOLD, 3.5)}
    <path fill="#2b7058" d="M22 34C4 26-6 46 8 54C16 56 20 50 17 45C24 88 30 120 62 120H122C152 120 168 92 156 68C148 56 132 62 132 74C134 90 118 96 98 92C74 88 60 80 52 56C46 40 36 34 22 34Z"/>
    ${line("M23 37C40 38 46 44 51 58C60 82 76 90 98 94C122 97 137 90 134 74", GOLD, 3.2)}${line("M40 84C52 78 60 90 52 97C46 101 41 94 47 91M56 102C74 90 88 100 82 109C76 114 70 106 77 103M94 108C106 98 122 102 118 110M130 104C146 98 148 82 140 82C134 84 138 91 142 88", GOLD, 2.6)}`;
  // Two abreast, each pair a little higher and steeper than the one behind.
  const pairs = [[222, 128, -4], [322, 104, -10], [420, 62, -19], [506, 4, -31]], coats = [["#9a5a34", "#e2b98a"], ["#7a4630", "#c99a70"], ["#b8743f", "#efd2a2"], ["#8a4a2c", "#d6a878"], ["#e9d9bd", "#fffaf0"], ["#a4633a", "#e6c08a"], ["#80492f", "#cfa27a"], ["#c08048", "#f3d9ab"]];
  const spot = (i: number, far: boolean) => { const [x, y, a] = pairs[i]; return [x + (far ? 28 : 0), y - (far ? 34 : 0), a]; };
  const team = (far: boolean) => pairs.map((_, i) => { const [x, y, a] = spot(i, far), k = i * 2 + (far ? 1 : 0), [coat, pale] = coats[k];
    return `<g transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${far ? 0.36 : 0.4}) translate(-112 -58)"><g class="hoof" style="--i:${k}">${stag(coat, true, "sleigh", i * 0.21 + (far ? 0.4 : 0), pale)}</g></g>`; }).join("");
  const rein = (far: boolean) => { let d = "M149 146", at = [149, 146]; pairs.forEach((_, i) => { const [x, y] = spot(i, far), to = [x + 27, y + 4]; d += `Q${n((at[0] + to[0]) / 2)} ${n((at[1] + to[1]) / 2 + 9)} ${n(to[0])} ${n(to[1])}`; at = to; }); return line(d, "#f0d9a4", 1.6) + line(d, "#fffaf0", 4.5, 'stroke-dasharray="0 13"'); };
  // Stardust streaming out behind, curling under and away.
  let dust = "", big = "";
  for (let i = 0; i < 190; i++) { const u = r() ** 0.8, x = 40 - u * 290, y = 214 + Math.sin(u * 5.2) * 34 + u * 10 + (r() - 0.5) * (12 + u * 46), k = (1 - u * 0.65) * (0.7 + r() * 2); dust += `M${n(x)} ${n(y)}h${n(k * 0.1)}`; if (i % 13 === 0) big += cross4(x, y - 5, 5 + r() * 6 * (1 - u)); }
  return svg("-250 -120 870 400", `<defs><radialGradient id="lamp"><stop offset="0" stop-color="#ffe88f" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd55e" stop-opacity=".4"/><stop offset="1" stop-color="#ffd55e" stop-opacity="0"/></radialGradient><linearGradient id="robe" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#8e1320"/><stop offset=".55" stop-color="#cf2430"/><stop offset="1" stop-color="#a5161f"/></linearGradient><linearGradient id="sack" x1="0" x2="1"><stop offset="0" stop-color="#54451f"/><stop offset="1" stop-color="#8d7434"/></linearGradient></defs>
    <g class="dust">${line(dust, "#ffeeb8", 3)}<path d="${big}" fill="#fff6d8"/></g>
    ${team(true)}${rein(true)}<g transform="translate(14 86) scale(.92)"><g class="sled-sway">${sled}</g></g>${team(false)}${rein(false)}`);
})();

/** A limb covered in fur. Hair lies along `way` (1 follows the points, -1 runs back up them) and ripples with `wave`. */
function pelt(p: Pt[], way: number, shag: number, seed: number, wave: number, hairs: number) {
  const r = seeded(seed), s: Pt[] = [], at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 7; k++) {
    const t = k / 7, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    s.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as Pt);
  }
  if (way < 0) s.reverse();
  const flow = s.map((q, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const lock = (i: number, v: number, len: number, lift: number) => {
    const [x, y, w] = s[i], [fx, fy] = flow[i], bend = Math.sin(wave + i * 0.55) * 0.35 + lift * Math.sign(v || 1), px = x - fy * w * v, py = y + fx * w * v;
    return [px, py, px + (fx - fy * bend) * len, py + (fy + fx * bend) * len];
  };
  // The skin, then ragged locks all along both edges.
  let coat = bone(p), hair = "";
  s.forEach(([, , w], i) => { if (w > 2.5) for (const v of [-1, 1]) { const len = shag * (0.7 + r() * 0.7), [x, y, tx, ty] = lock(i, v * 0.86, len, 0.4), [fx, fy] = flow[i], h = Math.min(w * 0.5, 4.6); coat += `M${n(x - fx * h)} ${n(y - fy * h)}L${n(tx)} ${n(ty)}L${n(x + fx * h)} ${n(y + fy * h)}Z`; } });
  for (let k = 0; k < hairs; k++) {
    const i = Math.floor(r() * s.length), v = r() * 1.9 - 0.95, len = shag * (0.55 + r() * 0.6);
    if (s[i][2] < 3) continue;
    const [x, y, tx, ty] = lock(i, v, len, 0.12), [fx, fy] = flow[i], c = (r() - 0.5) * 5;
    hair += `M${n(x)} ${n(y)}Q${n((x + tx) / 2 - fy * c)} ${n((y + ty) / 2 + fx * c)} ${n(tx)} ${n(ty)}`;
  }
  return [coat, hair];
}

/** A wolf cut in black with every hair scratched out in white. Its fur, tail and breath never stop moving. */
export const wolf = (() => {
  const S = Math.sin, T = Math.PI * 2;
  const fur = (parts: string[][], extra = "") => `<path class="pelt" d="${parts.map((q) => q[0]).join("")}"/><path class="hair" d="${parts.map((q) => q[1]).join("")}"/>${extra}`;
  const limb = (p: Pt[], seed: number) => { const [x, y] = p.at(-1)!; return [bone(p), pelt(p.slice(0, -1), 1, 5, seed, 0, 10)[1] + [0, 3, 6].map((k) => `M${n(x - 3 + k)} ${n(y - 1)}l2 3`).join("")]; };
  const head = (x: number, y: number) => {
    const bones: Pt[][] = [[[120, 27, 14], [140, 23, 9.5], [156, 21, 5], [172, 18, 3.4]], [[128, 34, 9], [146, 29, 4.5], [164, 25, 2.4]], [[126, 17, 6.5], [108, 3, 4.4], [90, -6, 0.6]], [[133, 14, 6], [120, -8, 4], [108, -22, 0.6]]];
    return `<g transform="translate(${n(x)} ${n(y)})"><g class="head"><path class="pelt" d="${bones.map((b) => bone(b)).join("")}"/>
      <path class="hair" d="M122 15Q110 5 98-2M125 19Q113 11 103 4M130 11Q121-4 113-14M118 20q-7 5-8 13M113 24q-6 6-6 13M122 34q-6 5-8 12M116 32q-5 6-5 12M130 38q-6 5-7 11M138 36q-4 4-5 9M126 26q-6 3-9 9M150 15l4 0M157 14l4 0M164 14l3 0M147 31l5-1M155 28l4-1"/>
      <path class="lit" d="M133 22C138 14.5 146 15 153 20.5C148 20 146 23.5 141 23C138 22.7 136 21.5 133 22Z"/><path fill="none" class="hair" d="M129 17Q139 8 151 14"/><path class="ink" d="M142 17.5q4 0.5 4 4q-4 1.5-5-0.5z"/></g></g>`;
  };
  const stand = gallop((p) => {
    const b = S(p * T) * 1.3, w = p * T, q = (k: number, a: number) => S(w - k) * a;
    return fur([limb([[100, 78, 9], [99, 106, 5], [96, 133, 4], [105, 138, 3.4]], 3), limb([[60, 76, 13], [66, 100, 6.5], [54, 117, 4.2], [58, 134, 3.6], [67, 138, 3]], 4)])
      + fur([pelt([[34, 70, 8], [10, 70 + q(0.4, 3), 12], [-14, 84 + q(1, 5), 15], [-24 + q(1.6, 4), 110, 15], [-6 + q(2.2, 7), 130 + q(2.2, 3), 11], [22 + q(2.8, 11), 127 + q(2.8, 9), 1]], 1, 13, 7, w, 46)])
      + fur([limb([[114, 78, 11], [118, 106, 5.6], [115, 133, 4.4], [125, 138, 3.6]], 1), limb([[46, 78, 17], [51, 102, 8.5], [36, 118, 4.8], [40, 135, 4], [50, 138, 3.4]], 2),
        pelt([[42, 74, 17], [76, 72 - b * 0.5, 15 + b * 0.4], [108, 66 - b, 21 + b * 0.6]], -1, 9, 5, w, 58), pelt([[108, 76, 22 + b * 0.5], [118, 52 - b, 20], [127, 28 - b, 13]], -1, 14, 6, w, 58)]) + head(0, -b);
  });
  const run = gallop((p) => {
    const w = p * T, up = S(w) * 5, d = -S(w) * 4;
    return fur([limb(leg(108, 80 + d, p + 0.13, 30, 32, 9), 3), limb(leg(54, 80 + up, p + 0.65, 31, 33, 12), 4)])
      + fur([pelt([[36, 70 + up, 8], [8, 62 + S(w - 0.8) * 7, 13], [-24, 60 + S(w - 1.7) * 11, 15], [-60, 54 + S(w - 2.6) * 16, 1]], 1, 13, 7, w * 2, 46)])
      + fur([limb(leg(114, 82 + d, p, 30, 32, 11), 1), limb(leg(46, 80 + up, p + 0.52, 31, 33, 16), 2),
        pelt([[42, 74 + up, 17], [78, 70, 14], [110, 70 + d, 21]], -1, 11, 5, w * 2, 58), pelt([[110, 76 + d, 21], [122, 56 + d, 19], [130, 36 + d, 13]], -1, 15, 6, w * 2, 58)]) + head(3, 8 + d);
  });
  return svg("-78 -44 262 188", `<g class="stand">${stand}</g><g class="run">${run}</g>`);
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
