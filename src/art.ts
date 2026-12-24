// Ink drawings: scrollwork, creatures and scenery, all generated as SVG text.
// Nothing here ever contains words typed by a visitor.

export const INK = "#1f1830";
const n = (v: number) => v.toFixed(1);

/** A tapering tendril that winds into a curl. `k` is how tightly it winds; its sign picks the side. */
export function tendril(x: number, y: number, dir: number, len: number, k: number, w: number, wobble = 0) {
  const steps = 80, left: string[] = [], right: string[] = [];
  let a = dir;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, half = (w / 2) * (1 - u) ** 0.7 * (0.75 + 0.6 * Math.sin(u * Math.PI)) + 0.5 + Math.sin(i * 1.9) * wobble * (1 - u);
    left.push(`${n(x + Math.sin(a) * half)} ${n(y - Math.cos(a) * half)}`);
    right.push(`${n(x - Math.sin(a) * half)} ${n(y + Math.cos(a) * half)}`);
    a += (-0.18 * k + 3.9 * k * u ** 1.9) * (5.6 / steps);
    x += (Math.cos(a) * len) / steps;
    y += (Math.sin(a) * len) / steps;
  }
  return `M${left.join("L")}L${right.reverse().join("L")}Z`;
}

export const heart = (x: number, y: number, s: number, turn = 0) =>
  `<path transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${s})" d="M0 9C-4 4-11 1-10-5C-9-11-2-11 0-5C2-11 9-11 10-5C11 1 4 4 0 9Z"/>`;

export function burst(x: number, y: number, r: number, points = 8) {
  let d = "";
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2, l = i % 2 ? r * 0.55 : r;
    d += `M${n(x)} ${n(y)}L${n(x + Math.cos(a) * l)} ${n(y + Math.sin(a) * l)}`;
  }
  return d;
}

export const svg = (box: string, body: string, cls = "") =>
  `<svg class="${cls}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;

// ---------- creatures ----------

export function deer(fill: string, antlers = true, line = INK) {
  return svg("-22 -36 272 222", `<g fill="${fill}" stroke="${line}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path class="leg b" d="M60 112C40 126 24 134 10 148L-14 176L-7 179L22 156C40 146 62 140 76 120Z"/>
    <path class="leg f" d="M146 108C170 118 190 126 206 144L216 172L223 170L214 138C200 118 176 104 160 98Z"/>
    <path d="M42 90C31 84 27 73 34 66C41 71 47 80 49 88Z"/>
    ${antlers ? `<path fill="none" stroke-width="4" d="M170 26C162 8 176-4 170-28M167 8C155 3 150-8 153-20M171-6C183-9 189-18 187-30M178 26C180 12 196 8 202-8M190 11C200 12 208 6 211-4"/>` : ""}
    <path d="M38 96C34 84 44 80 56 84C90 92 120 88 148 86C155 70 156 52 158 40C158 30 168 23 178 27L205 38C209 41 206 47 200 47L181 49C178 70 181 92 172 108C166 122 148 126 130 120C104 114 84 118 66 122C48 124 38 112 38 96Z"/>
    <path class="leg b" d="M44 104C36 122 24 128 6 136L-18 158L-12 163L12 148C36 142 58 136 68 118Z"/>
    <path class="leg f" d="M150 110C174 116 192 108 208 102L242 116L240 123L208 113C190 122 168 128 146 121Z"/>
    <path d="M163 31C152 27 145 17 147 9C158 11 169 19 171 28Z"/>
    <path fill="none" d="M182 35q5-3 9 1M192 44q5 2 9-1"/><circle cx="205" cy="41" r="2.6" fill="${line}"/></g>
    <g fill="#fff3d6"><circle cx="70" cy="98" r="2.6"/><circle cx="86" cy="104" r="2"/><circle cx="100" cy="98" r="2.6"/><circle cx="118" cy="103" r="2"/><circle cx="58" cy="106" r="1.8"/></g>`);
}

export const fawn = svg("-6 -6 172 190", `<g fill="#b06a3c" stroke="#1f1830" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M34 92C26 120 34 140 30 176L38 176C44 150 46 130 54 112ZM58 104C54 128 62 146 58 178L66 178C70 150 70 128 74 110ZM100 104C104 130 98 150 102 178L110 178C112 150 116 128 116 104ZM114 100C122 124 118 148 124 176L131 175C130 148 132 122 128 96Z"/>
  <path d="M24 82C22 66 44 60 66 66C84 70 98 66 106 52C102 42 106 32 114 28C104 24 98 12 100 2C112 4 120 14 122 24L130 24C132 12 142 4 154 4C154 16 146 26 138 30C144 38 144 50 136 58C138 82 134 104 116 112C92 118 60 116 42 112C30 108 24 96 24 82Z"/>
  <path fill="#f8efdc" stroke="none" d="M50 104C70 114 100 110 112 96C104 90 60 92 50 104Z"/></g>
  <g fill="${INK}"><ellipse class="eye" cx="115" cy="40" rx="3.4" ry="4.4"/><ellipse class="eye" cx="134" cy="40" rx="3.4" ry="4.400"/><path d="M121 51h7l-3.500 4z"/></g>
  <g fill="#f8efdc"><circle cx="42" cy="78" r="3.500"/><circle cx="56" cy="74" r="3"/><circle cx="68" cy="82" r="3.500"/><circle cx="50" cy="88" r="2.500"/><circle cx="84" cy="78" r="3"/></g>`);

export const bird = (body: string, wing: string) => svg("0 0 120 90", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="${body}" d="M4 40L28 44C34 28 56 24 74 32C80 22 96 20 102 32L117 38L101 43C98 62 76 72 54 66C42 63 34 56 28 52L6 56L16 48Z"/>
  <path class="wing" fill="${wing}" d="M48 42C40 26 30 14 16 6C40 4 66 12 74 38C68 50 54 52 48 42Z"/>
  <path fill="none" d="M46 28q8 2 12 10M36 16q12 4 20 16"/><circle cx="93" cy="32" r="2.500" fill="${INK}"/></g>`);

export const cat = svg("0 0 170 120", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="none" stroke-width="9" d="M34 80C14 82 4 66 12 52C18 42 28 48 24 56"/>
  <path fill="#3a3342" d="M30 76C36 60 70 58 100 64C108 58 112 52 114 44L112 24L124 34C130 32 138 32 144 34L156 24L154 46C158 62 146 74 130 74C126 86 122 92 126 104L116 106L108 88C94 94 72 94 62 90L52 108L42 106L46 90C36 90 28 86 30 76Z"/>
  <path class="wing" fill="#f8efdc" d="M72 64C60 44 40 30 22 26C30 18 42 18 50 22C46 14 50 8 58 6C76 16 92 40 92 62C86 68 78 68 72 64Z"/>
  <path fill="none" d="M50 22q18 12 28 30M36 25q22 10 34 28"/>
  <path fill="#b8202e" d="M114 32C116 14 130 2 152 4C164 6 168 16 164 24C158 14 150 16 154 32Z"/><path fill="#f8fafc" d="M110 34C110 27 116 27 134 27S158 27 158 34S152 39 134 38S110 41 110 34Z"/><circle cx="164" cy="25" r="6" fill="#f8fafc"/></g>
  <g class="eye" fill="#f0c04a"><ellipse cx="127" cy="50" rx="5" ry="6"/><ellipse cx="144" cy="50" rx="5" ry="6"/></g>
  <g fill="${INK}"><ellipse cx="128" cy="50" rx="1.800" ry="5"/><ellipse cx="145" cy="50" rx="1.800" ry="5"/></g>
  <path d="M133 59h6l-3 4z" fill="#d98a8a"/><path d="M118 60l-14-2M118 64l-12 4M152 60l13-3M152 64l12 4" stroke="#f8efdc" stroke-width="1.500"/>`);

/** A folded-paper star, gold on one side of every point. */
export const star = (() => {
  let out = "";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 26 : 48, q = Math.PI / 8;
    const p = (rr: number, aa: number) => `${n(50 + Math.cos(aa) * rr)} ${n(50 + Math.sin(aa) * rr)}`;
    out += `<path fill="#f3d27a" d="M50 50L${p(12, a - q)}L${p(r, a)}Z"/><path fill="#cf962f" d="M50 50L${p(r, a)}L${p(12, a + q)}Z"/>`;
  }
  return svg("0 0 100 100", `<g stroke="${INK}" stroke-width="1.2" stroke-linejoin="round">${out}</g>`);
})();

export const moon = svg("0 0 140 140", `<circle cx="70" cy="70" r="60" fill="#f8efdc" stroke="${INK}" stroke-width="3"/>
  <g fill="#e6d6b4"><circle cx="98" cy="36" r="9"/><circle cx="112" cy="58" r="5"/><circle cx="34" cy="104" r="7"/></g>
  <g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path class="eye" d="M36 62q10 9 20 0M80 62q10 9 20 0"/><path d="M69 62q-8 16 2 19M56 95q13 9 26 0"/></g>`);

export const sleigh = svg("0 0 250 170", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#7a4a2a" d="M44 78C30 40 60 14 92 24C128 10 152 40 142 80Z"/><path fill="none" d="M74 26C80 34 92 34 98 25"/>
  <path fill="#2f8a4c" d="M118 44H158V82H118Z"/><path fill="#e9b949" d="M134 44H142V82H134ZM138 44C126 30 118 40 138 44C158 40 150 30 138 44Z"/><path fill="#c9d6e6" d="M40 52H70V82H40Z"/><path fill="#b8202e" d="M51 52H58V82H51Z"/>
  <path fill="#b8202e" d="M14 42C2 44 4 26 18 28C34 32 32 66 52 74C90 84 140 84 168 70C186 60 190 40 210 38C224 38 224 54 212 54C204 54 200 72 188 96C176 118 60 122 40 108C24 96 28 48 14 42Z"/>
  <path fill="none" stroke="#e9b949" stroke-width="4" d="M46 92C80 104 140 104 176 88M70 100q8-14 18 0q8-14 18 0q8-14 18 0q8-14 18 0"/>
  <path fill="none" stroke-width="11" d="M20 140H196C224 140 236 116 220 106M64 116V138M158 116V138"/><path fill="none" stroke="#e9b949" stroke-width="5" d="M20 140H196C224 140 236 116 220 106M64 116V138M158 116V138"/></g>`);

// ---------- frame and scenery ----------

const leaf = (x: number, y: number, turn: number, k: number, fill: string) =>
  `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${k})" fill="${fill}" d="M0 0C6-3 7-10 14-12C16-6 21-9 28-13C30-6 36-7 43-9C45-4 52-2 60 0C52 2 45 4 43 9C36 7 30 6 28 13C21 9 16 6 14 12C7 10 6 3 0 0Z"/><path transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${k})" fill="none" stroke-width="1.6" d="M4 0H50"/>`;
const berries = (x: number, y: number, r: number) => [[0, 0], [1.7, 0.7], [0.5, 1.8]].map(([a, b]) => `<circle cx="${n(x + a * r)}" cy="${n(y + b * r)}" r="${r}" fill="#b8202e"/>`).join("");

/** Holly in the corner, with two gold curls growing out of it. */
export const corner = svg("0 0 260 260", `<g fill="#e9b949" stroke="${INK}" stroke-width="1.500">
  ${[[20, 16, 0.1, 270, 0.8, 9], [16, 20, 1.47, 270, -0.8, 9], [70, 20, 0.7, 100, -1.1, 6], [20, 70, 0.87, 100, 1.1, 6]].map(([x, y, d, l, k, w]) => `<path d="${tendril(x, y, d, l, k, w)}"/>`).join("")}</g>
  <g stroke="${INK}" stroke-width="2" stroke-linejoin="round">${leaf(20, 24, 8, 1.35, "#2a7a45")}${leaf(24, 20, 82, 1.35, "#1f6b45")}${leaf(24, 24, 45, 1.5, "#37915a")}${berries(24, 22, 8.5)}</g>`);

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function cloud(x: number, y: number, w: number, fill: string, seed: number) {
  const r = rand(seed), bumps = 7;
  let d = `M${n(x)} ${n(y)}`, px = x;
  for (let i = 0; i < bumps; i++) {
    const step = (w / bumps) * (0.75 + r() * 0.5), up = -Math.sin(((i + 0.8) / bumps) * Math.PI) * w * 0.16;
    d += `A${n(step * 0.62)} ${n(step * 0.58)} 0 0 1 ${n(px + step)} ${n(i === bumps - 1 ? y : y + up)}`;
    px += step;
  }
  return `<path d="${d}C${n(px + 60)} ${n(y + 26)} ${n(x - 60)} ${n(y + 26)} ${n(x)} ${n(y)}Z" fill="${fill}" stroke="${INK}" stroke-width="2.500"/>`;
}

/** A pine with snow resting on every bough. */
function pine(x: number, base: number, h: number, fill: string, r: () => number) {
  const tiers = 5, w = h * 0.3;
  let out = `<path d="M${n(x - h * 0.03)} ${base}V${n(base - h * 0.2)}H${n(x + h * 0.03)}V${base}Z" fill="#4a3028"/>`;
  for (let i = tiers - 1; i >= 0; i--) {
    const t = (i + 1) / tiers, top = base - h + (h * 0.74 * i) / tiers, bot = base - h + h * 0.9 * t, half = w * (0.3 + 0.7 * t) * (0.92 + r() * 0.16);
    const teeth = 6;
    let hem = "", drip = "";
    for (let k = 0; k <= teeth; k++) { const u = 1 - (k / teeth) * 2; hem += `L${n(x + half * u)} ${n(bot + (k % 2 ? -h * 0.03 : 0) - Math.abs(u) * h * 0.025)}`; }
    const s = 0.62, my = top + (bot - top) * s;
    for (let k = 0; k <= 6; k++) { const u = 1 - (k / 6) * 2; drip += `L${n(x + half * s * u)} ${n(my + (k % 2 ? h * 0.035 : -h * 0.012))}`; }
    out += `<path d="M${n(x)} ${n(top)}${hem}Z" fill="${fill}"/><path d="M${n(x)} ${n(top)}${drip}Z" fill="var(--drift)" stroke-width="1.600"/>`;
  }
  return out;
}

function cottage(x: number, y: number, k: number, wall: string, church = false) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
    ${church ? `<path fill="${wall}" d="M-62 0V-92H-26V0Z"/><path fill="var(--drift)" d="M-68-88L-44-160L-20-88Z"/><path d="M-44-160V-182M-52-174H-36" fill="none"/><circle cx="-44" cy="-66" r="8" fill="#ffd977"/>` : `<path fill="#7a4a3a" d="M22-74V-104H38V-62Z"/><path fill="var(--drift)" d="M19-102H41V-110H19Z"/>`}
    <path fill="${wall}" d="M-48 0V-46H48V0Z"/><path fill="var(--drift)" d="M-60-42C-40-60-20-80 0-94C20-80 40-60 60-42C54-34 46-40 40-36C32-30 26-42 16-38C8-34 0-42-10-38C-20-34-28-40-36-36C-44-32-52-34-60-42Z"/>
    <path fill="#5a3426" d="M-9 0V-26C-9-34 9-34 9-26V0Z"/><g class="window" fill="#ffd977"><path d="M-37-12V-30H-20V-12ZM20-12V-30H37V-12Z"/><path fill="none" d="M-28-30V-12M-37-21H-20M28-30V-12M20-21H37"/></g></g>`;
}

const flake = (x: number, y: number, sx: number, sy: number) => {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (r: number, o: number) => `${n(x + (c * r - s * o) * sx)} ${n(y + (s * r + c * o) * sy)}`;
    d += `M${n(x)} ${n(y)}L${at(30, 0)}M${at(26, 8)}L${at(17, 0)}L${at(26, -8)}M${at(16, 6)}L${at(9, 0)}L${at(16, -6)}`;
  }
  return d;
};

export const GROUND = 640; // where the terrace starts, out of 1100

export function landscape() {
  const r = rand(77);
  let back = "", front = "", twigs = "", tiles = "", swags = "", lamps = "", drifts = "";
  for (let i = 0; i < 34; i++) back += pine(i * 62 + r() * 40 - 20, 440, 100 + r() * 130, `var(--pine${i % 2 ? 1 : 2})`, r);
  for (const [x, h] of [[60, 300], [190, 220], [420, 250], [560, 190], [1395, 210], [1520, 280], [1660, 220], [1800, 310], [1950, 240]]) front += pine(x, 505, h, "var(--pine1)", r);
  for (let i = 0; i < 40; i++) { const x = r() * 2000, y = 486 + r() * 30; twigs += `M${n(x)} ${n(y)}q2-10 ${n(r() * 10 - 5)}-${n(14 + r() * 12)}M${n(x)} ${n(y - 6)}l7-7`; }
  let bars = "", caps = "";
  for (let x = 0; x <= 2000; x += 50) {
    bars += `M${x} ${GROUND + 6}V508M${x - 6} 516L${x} 496L${x + 6} 516`;
    caps += `<path d="M${x - 9} 512C${x - 9} 498 ${x + 9} 498 ${x + 9} 512Z" fill="var(--drift)"/>`;
    const f = x % 100 ? -1 : 1, m = x + 25;
    bars += `M${m} 632C${m - 19 * f} 616 ${m - 19 * f} 590 ${m} 580C${m + 15 * f} 574 ${m + 15 * f} 594 ${m + 4 * f} 592`;
  }
  bars += `M0 536H2000M0 ${GROUND - 6}H2000`;
  const iron = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${bars}" stroke="${INK}" stroke-width="9"/><path d="${bars}" stroke="var(--iron)" stroke-width="4.500"/></g>`;
  for (let x = 0; x < 2000; x += 200) {
    let d = "";
    for (let k = 0; k <= 26; k++) {
      const u = k / 26, px = x + u * 200, py = 538 + Math.sin(u * Math.PI) * 44;
      for (const a of [-2.3, -0.8, 0.6, 2.2]) d += `M${n(px)} ${n(py)}l${n(Math.cos(a) * 13)} ${n(Math.sin(a) * 13)}`;
      if (k % 6 === 3) swags += berries(px, py, 4);
    }
    swags = `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#2f7d49" stroke-width="4" stroke-linecap="round"/>` + swags;
    if (x % 400) swags += `<g fill="#b8202e"><path d="M${x} 536C${x - 40} 508 ${x - 42} 560 ${x} 538C${x + 42} 560 ${x + 40} 508 ${x} 536Z"/><path d="M${x - 3} 540L${x - 20} 582L${x - 7} 576ZM${x + 3} 540L${x + 20} 582L${x + 7} 576Z"/><circle cx="${x}" cy="538" r="7"/></g>`;
    else lamps += `<circle class="lampglow" cx="${x}" cy="450" r="96" fill="url(#lamp)" stroke="none"/><path d="M${x - 5} 640V486H${x + 5}V640Z" fill="var(--iron)"/><path d="M${x - 16} 486L${x - 21} 434H${x + 21}L${x + 16} 486Z" fill="#ffe08a"/><path d="M${x} 434V486M${x - 20} 486H${x + 20}" fill="none"/><path d="M${x - 28} 436C${x - 18} 412 ${x + 18} 412 ${x + 28} 436Z" fill="var(--drift)"/><path d="M${x} 416V404" fill="none"/>`;
  }
  const rows = [GROUND, 672, 722, 800, 922, 1110], at = (c: number, y: number) => 1000 + c * 150 * (0.5 + ((y - GROUND) / 470) * 1.7);
  for (let i = 0; i < rows.length - 1; i++) for (let c = -14; c < 14; c++) {
    const [a, b] = [rows[i], rows[i + 1]], dark = (i + c) & 1;
    if (at(c + 1, b) < -200 || at(c, b) > 2200) continue;
    tiles += `<path d="M${n(at(c, a))} ${a}L${n(at(c + 1, a))} ${a}L${n(at(c + 1, b))} ${b}L${n(at(c, b))} ${b}Z" fill="var(--stone${dark ? 1 : 2})"/>`;
    if (dark && i) { const m = a + (b - a) * 0.5, k = (b - a) / 74; tiles += `<path d="${flake((at(c, m) + at(c + 1, m)) / 2, m, k * 1.9, k)}" fill="none" stroke="var(--drift)" stroke-width="${n(1.6 + k)}" stroke-linecap="round" opacity=".75"/>`; }
  }
  for (const [x, y, w] of [[180, 690, 260], [760, 668, 200], [1420, 676, 260], [1840, 720, 300], [420, 830, 330], [1560, 850, 380], [1010, 960, 420]])
    drifts += `<path d="M${x - w / 2} ${y}C${x - w * 0.36} ${y - w * 0.1} ${x - w * 0.2} ${y - w * 0.05} ${x - w * 0.05} ${y - w * 0.09}S${x + w * 0.36} ${y - w * 0.08} ${x + w / 2} ${y}C${x + w * 0.3} ${y + w * 0.07} ${x - w * 0.3} ${y + w * 0.07} ${x - w / 2} ${y}Z" fill="var(--drift)"/>`;
  return svg("0 0 2000 1100", `<defs><radialGradient id="lamp"><stop offset="0.15" stop-color="#ffd977"/><stop offset="1" stop-color="#ffd977" stop-opacity="0"/></radialGradient></defs>
    <g class="clouds">${cloud(120, 330, 520, "var(--cloud2)", 5)}${cloud(1320, 300, 600, "var(--cloud2)", 9)}${cloud(560, 384, 480, "var(--cloud1)", 21)}${cloud(1060, 386, 420, "var(--cloud1)", 33)}</g>
    <g stroke="${INK}" stroke-width="2" stroke-linejoin="round">
      <path d="M-10 420C160 380 300 420 500 392S860 420 1040 396S1400 424 1600 390S1880 396 2010 420V560H-10Z" fill="var(--hill2)" stroke-width="2.500"/>${back}
      <path d="M-10 452C200 420 380 470 640 444S1000 470 1240 440S1700 470 2010 440V660H-10Z" fill="var(--hill1)" stroke-width="2.500"/>
      ${cottage(300, 470, 0.92, "#a8483a")}${cottage(690, 462, 0.78, "#c9974a", true)}${cottage(1290, 464, 0.84, "#8a4a52")}${cottage(1470, 476, 0.7, "#b8763c")}${front}
      <path d="M-10 512C240 484 420 520 760 502S1240 520 1500 500S1860 512 2010 496V660H-10Z" fill="var(--drift)" stroke-width="2.500"/>
      <path d="M560 566C660 536 1220 532 1400 560C1500 584 1440 616 1240 622S640 624 560 600C528 588 530 576 560 566Z" fill="var(--ice)"/>
      <path d="M660 584q120-22 240 2t260-6M900 606q140-14 280 0M1180 560q80 6 130 20" fill="none" stroke="var(--drift)" stroke-width="4" stroke-linecap="round"/></g>
    <path d="${twigs}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    ${iron}<g stroke="${INK}" stroke-width="2" stroke-linejoin="round">${caps}${swags}${lamps}<rect y="${GROUND}" width="2000" height="470" fill="var(--stone2)" stroke="none"/>${tiles}${drifts}</g>`);
}

// ---------- the 1960s dungeon card ----------

/** Fat psychedelic scrolls growing out of a corner. Colours come from CSS variables. */
export const flourish = svg("0 0 200 200", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
  <g fill="var(--scroll)"><path d="${tendril(198, 128, -2.95, 235, -0.62, 38, 1.2)}"/><path d="${tendril(128, 198, -1.76, 235, 0.62, 38, 1.2)}"/>
  <path d="${tendril(186, 186, -2.36, 250, 0.42, 32, 1.2)}"/><path d="${tendril(198, 84, -3.3, 150, 0.6, 17, 0.8)}"/><path d="${tendril(84, 198, -1.41, 150, -0.6, 17, 0.8)}"/></g></g>`);

export const crest = svg("0 0 120 110", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><g fill="var(--scroll)">
  <path d="${tendril(56, 34, -1.9, 62, -1.15, 11, 0.500)}"/><path d="${tendril(64, 34, -1.24, 62, 1.15, 11, 0.500)}"/><path d="M60 34L56 4L65 12Z"/>
  <path d="M60 106C40 88 10 78 12 48C14 22 44 16 60 36C76 16 106 22 108 48C110 78 80 88 60 106Z"/></g>
  <g fill="var(--heart)">${heart(60, 60, 2.7)}</g></g>`);

/** Front of the card: a dungeon doorway with a gate, a goblet and curling smoke. */
export function cover() {
  let bricks = "", gate = "";
  for (let y = 0; y < 13; y++) for (let x = -1; x < 6; x++) bricks += `<rect x="${x * 74 + (y % 2) * 37}" y="${y * 44}" width="74" height="44" rx="7" fill="${["#6b5fd0", "#7a6bdc", "#5b4fbd"][(x * 5 + y * 3 + 9) % 3]}"/>`;
  for (let x = 108; x <= 292; x += 46) gate += `M${x} 520V${n(236 + Math.abs(x - 200) * 0.75)}m-7 14l7-20l7 20`;
  for (let x = 131; x <= 280; x += 46) gate += `M${x} 474c-19-8-19-30 0-34c14-2 12 15 3 13M${x} 474c19 8 19 30 0 34c-14 2-12-15-3-13`;
  gate += "M96 416H304M96 512H304";
  const smoke = "M196 330C150 306 236 292 196 268C140 244 262 236 210 212C168 192 226 180 204 158";
  return svg("0 0 400 560", `<rect width="400" height="560" fill="#6b5fd0"/><g stroke="${INK}" stroke-width="3">${bricks}</g>
    <path d="M74 560V262C74 150 140 96 200 62C260 96 326 150 326 262V560Z" fill="#a9a012" stroke="${INK}" stroke-width="4"/>
    <path d="M96 560V266C96 172 150 122 200 92C250 122 304 172 304 266V560Z" fill="#17091b" stroke="${INK}" stroke-width="4"/>
    <path d="M96 470L304 470L322 560L78 560Z" fill="#e61e8c" stroke="${INK}" stroke-width="3"/>
    <g fill="none" stroke-linecap="round"><path d="${smoke}" stroke="#fff3d6" stroke-width="15"/><path d="${smoke}" stroke="#ff8cc3" stroke-width="4"/></g>
    <g stroke="${INK}" stroke-width="3"><path fill="#cfe6f5" d="M152 336H248C248 378 226 392 206 394V444C224 448 232 454 234 462H166C168 454 176 448 194 444V394C174 392 152 378 152 336Z"/><ellipse cx="200" cy="337" rx="48" ry="11" fill="#e8194f"/></g>
    <g class="eyes" fill="#ffd23f" stroke="${INK}" stroke-width="2"><path d="M116 300q13-15 26 0q-13 11-26 0ZM258 300q13-15 26 0q-13 11-26 0Z"/><circle cx="129" cy="299" r="4" fill="${INK}"/><circle cx="271" cy="299" r="4" fill="${INK}"/></g>
    <path d="${burst(150, 196, 13)}${burst(256, 214, 10)}${burst(200, 122, 12)}" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${gate}" stroke="${INK}" stroke-width="11"/><path d="${gate}" stroke="#8fdcb4" stroke-width="5.500"/></g>
    <g stroke="${INK}" stroke-width="3" fill="#a6d90f">${[[4, 14, 0.12, 250, 0.62, 30], [14, 4, 1.45, 270, -0.62, 30], [6, 6, 0.8, 130, 0.5, 18]].map(([x, y, d, l, k, w]) => `<path d="${tendril(x, y, d, l, k, w, 1)}"/><path transform="translate(400 0) scale(-1 1)" d="${tendril(x, y, d, l, k, w, 1)}"/>`).join("")}</g>
    <g stroke="${INK}" stroke-width="3" fill="#e61e8c">${heart(38, 300, 1.900, -8)}${heart(362, 300, 1.900, 8)}${heart(38, 430, 1.500, 8)}${heart(362, 430, 1.500, -8)}</g>`);
}

/** Inside left of the card. */
export function inside() {
  const curls = [-2.62, -2.1, -1.04, -0.52, 0.52, 1.04, 2.1, 2.62, -1.75, -1.39, 1.75, 1.39].map((d, i) => [200, 280, d, i > 7 ? 330 : Math.abs(Math.cos(d)) > 0.7 ? 300 : 350, (d > -1.57 && d < 0) || d > 1.57 ? -0.5 : 0.5, i > 7 ? 30 : 46]);
  return svg("0 0 400 560", `<rect width="400" height="560" fill="var(--bg)"/><g stroke="${INK}" stroke-width="3" fill="var(--scroll)">${curls.map(([x, y, d, l, k, w]) => `<path d="${tendril(x, y, d, l, k, w, 1.200)}"/>`).join("")}</g>
    <g stroke="${INK}" stroke-width="3" fill="var(--heart)">${heart(200, 62, 2.300)}${heart(200, 498, 2.300, 180)}${heart(44, 280, 2.200, 90)}${heart(356, 280, 2.200, -90)}</g>`);
}
