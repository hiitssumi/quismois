// Ink drawings: scrollwork, creatures and scenery, all generated as SVG text.
// Nothing here ever contains words typed by a visitor.

export const INK = "#2a0f2b";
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

const svg = (box: string, body: string, cls = "") =>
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

export const fawn = svg("-6 -6 172 190", `<g fill="#ff3f97" stroke="#ffd9ec" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M34 92C26 120 34 140 30 176L38 176C44 150 46 130 54 112ZM58 104C54 128 62 146 58 178L66 178C70 150 70 128 74 110ZM100 104C104 130 98 150 102 178L110 178C112 150 116 128 116 104ZM114 100C122 124 118 148 124 176L131 175C130 148 132 122 128 96Z"/>
  <path d="M24 82C22 66 44 60 66 66C84 70 98 66 106 52C102 42 106 32 114 28C104 24 98 12 100 2C112 4 120 14 122 24L130 24C132 12 142 4 154 4C154 16 146 26 138 30C144 38 144 50 136 58C138 82 134 104 116 112C92 118 60 116 42 112C30 108 24 96 24 82Z"/>
  <path fill="#fff0f7" stroke="none" d="M50 104C70 114 100 110 112 96C104 90 60 92 50 104Z"/></g>
  <g fill="${INK}"><ellipse class="eye" cx="115" cy="40" rx="3.4" ry="4.4"/><ellipse class="eye" cx="134" cy="40" rx="3.4" ry="4.400"/><path d="M121 51h7l-3.500 4z"/></g>
  <g fill="#fff0f7"><circle cx="42" cy="78" r="3.500"/><circle cx="56" cy="74" r="3"/><circle cx="68" cy="82" r="3.500"/><circle cx="50" cy="88" r="2.500"/><circle cx="84" cy="78" r="3"/></g>`);

export const bird = (body: string, wing: string) => svg("0 0 120 90", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="${body}" d="M4 40L28 44C34 28 56 24 74 32C80 22 96 20 102 32L117 38L101 43C98 62 76 72 54 66C42 63 34 56 28 52L6 56L16 48Z"/>
  <path class="wing" fill="${wing}" d="M48 42C40 26 30 14 16 6C40 4 66 12 74 38C68 50 54 52 48 42Z"/>
  <path fill="none" d="M46 28q8 2 12 10M36 16q12 4 20 16"/><circle cx="93" cy="32" r="2.500" fill="${INK}"/></g>`);

export const cat = svg("0 0 170 120", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="none" stroke-width="9" d="M34 80C14 82 4 66 12 52C18 42 28 48 24 56"/>
  <path fill="${INK}" d="M30 76C36 60 70 58 100 64C108 58 112 52 114 44L112 24L124 34C130 32 138 32 144 34L156 24L154 46C158 62 146 74 130 74C126 86 122 92 126 104L116 106L108 88C94 94 72 94 62 90L52 108L42 106L46 90C36 90 28 86 30 76Z"/>
  <path fill="#fff3d6" d="M62 90C74 80 92 80 108 88C94 94 74 95 62 90Z"/>
  <path class="wing" fill="#fff3d6" d="M72 64C60 44 40 30 22 26C30 18 42 18 50 22C46 14 50 8 58 6C76 16 92 40 92 62C86 68 78 68 72 64Z"/>
  <path fill="none" d="M50 22q18 12 28 30M36 25q22 10 34 28"/></g>
  <g class="eye" fill="#ffd23f"><ellipse cx="127" cy="50" rx="5" ry="6"/><ellipse cx="144" cy="50" rx="5" ry="6"/></g>
  <g fill="${INK}"><ellipse cx="128" cy="50" rx="1.800" ry="5"/><ellipse cx="145" cy="50" rx="1.800" ry="5"/></g>
  <path d="M133 59h6l-3 4z" fill="#ff5aa8"/><path d="M118 60l-14-2M118 64l-12 4M152 60l13-3M152 64l12 4" stroke="#fff3d6" stroke-width="1.500"/>`);

export function star(fill = "#ffd23f") {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 25 : 46;
    d += `${i ? "L" : "M"}${n(50 + Math.cos(a) * r)} ${n(52 + Math.sin(a) * r)}`;
  }
  return svg("0 0 100 100", `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/><path d="${d}Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" transform="translate(50 52) scale(1.12) translate(-50 -52)"/>
    <g class="eye"><circle cx="40" cy="50" r="7" fill="#fff"/><circle cx="60" cy="50" r="7" fill="#fff"/><circle cx="41" cy="51" r="4.500" fill="${INK}"/><circle cx="59" cy="51" r="4.500" fill="${INK}"/></g>
    <path d="M46 61q4 5 8 0" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/><g fill="#ff8a5c"><circle cx="31" cy="59" r="3.500"/><circle cx="69" cy="59" r="3.500"/></g>`);
}

export const snail = svg("0 0 110 70", `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#ffd23f" d="M4 62C22 52 60 58 78 50C84 44 82 32 88 26C96 20 106 28 102 38C98 54 88 64 70 64Z"/><path fill="none" d="M90 26L84 12M98 25L102 11"/>
  <circle cx="84" cy="11" r="2.500" fill="${INK}"/><circle cx="102" cy="10" r="2.500" fill="${INK}"/>
  <circle cx="48" cy="34" r="25" fill="#3fae8c"/><path fill="none" d="M48 34c4-4 9 1 6 6c-5 8-17 3-16-7c1-13 20-15 26-3c4 9 1 17-5 22"/></g>`);

export const sun = svg("0 0 140 140", `<circle cx="70" cy="70" r="60" fill="#e8194f" stroke="${INK}" stroke-width="3"/>
  <g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path class="eye" d="M38 62q10-9 20 0M82 62q10-9 20 0"/><path d="M70 60q-9 18 2 20M54 92q16 13 32 0"/></g><g fill="#ff8a5c"><circle cx="40" cy="80" r="7"/><circle cx="100" cy="80" r="7"/></g>
  <path class="moon" d="M70 10A60 60 0 1 0 122 100A50 50 0 1 1 70 10Z" fill="#fff3d6" stroke="${INK}" stroke-width="3"/>`);

// ---------- frame and scenery ----------

/** Thin cream curls with little stars, for the corners of the window. */
export const corner = svg("0 0 260 260", `<g fill="#fff3d6">
  ${[[14, 14, 0.12, 330, 1.05, 8], [14, 14, 1.45, 330, -1.05, 8], [70, 24, 0.75, 130, -1.2, 6], [24, 70, 0.8, 130, 1.2, 6], [150, 30, -0.2, 90, -1.2, 5], [30, 150, 1.8, 90, 1.2, 5], [12, 12, 0.78, 90, 1.1, 6]]
    .map(([x, y, d, l, k, w]) => `<path d="${tendril(x, y, d, l, k, w)}"/>`).join("")}</g>
  <path d="${burst(120, 92, 15)}${burst(92, 128, 11)}${burst(208, 44, 9)}${burst(46, 208, 9)}" stroke="#fff3d6" stroke-width="2.500" stroke-linecap="round"/>`);

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function cloud(x: number, y: number, w: number, fill: string, seed: number) {
  const r = rand(seed), bumps = 7;
  let d = `M${n(x)} ${n(y)}`, px = x;
  for (let i = 0; i < bumps; i++) {
    const step = (w / bumps) * (0.75 + r() * 0.5), up = -Math.sin(((i + 0.8) / bumps) * Math.PI) * w * 0.16;
    const ny = i === bumps - 1 ? y : y + up;
    d += `A${n(step * 0.62)} ${n(step * 0.58)} 0 0 1 ${n(px + step)} ${n(ny)}`;
    px += step;
  }
  return `<path d="${d}C${n(px + 60)} ${n(y + 26)} ${n(x - 60)} ${n(y + 26)} ${n(x)} ${n(y)}Z" fill="${fill}" stroke="${INK}" stroke-width="2.500"/>`;
}

function pine(x: number, base: number, h: number, fill: string, r: () => number) {
  const w = h * 0.36, tiers = 11, left: string[] = [], right: string[] = [];
  for (let i = 0; i < tiers; i++) {
    const t = (i + 1) / tiers, y = base - h + h * 0.94 * t, half = w * t * (0.8 + r() * 0.35);
    left.push(`${n(x - half)} ${n(y + r() * 9)}L${n(x - half * 0.42)} ${n(y - 3)}`);
    right.push(`${n(x + half)} ${n(y + r() * 9)}L${n(x + half * 0.42)} ${n(y - 3)}`);
  }
  const back = right.reverse().map((p) => p.split("L").reverse().join("L"));
  return `<path d="M${n(x)} ${n(base - h)}L${left.join("L")}L${n(x)} ${base}L${back.join("L")}Z" fill="${fill}"/>`;
}

function rose(x: number, y: number, s: number) {
  let out = "";
  for (const [count, r, p] of [[5, 27, 17], [5, 13, 10]]) for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (r > 20 ? 0 : 0.6);
    out += `<circle cx="${n(Math.cos(a) * r)}" cy="${n(Math.sin(a) * r)}" r="${p}"/>`;
  }
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * 10)} ${n(s * 4)}) scale(.1)" fill="#d6196f" fill-opacity=".55" stroke="${INK}" stroke-width="3">${out}<circle r="7"/></g>`;
}

export const GROUND = 640; // where the terrace starts, out of 1100

export function landscape() {
  const r = rand(77);
  let trees = "", grass = "", water = "", fence = "", tiles = "";
  for (let i = 0; i < 46; i++) trees += pine(i * 46 + r() * 34 - 20, 452, 110 + r() * 190, ["#3b1647", "#4a1c50", "#2c3a2c", "#241033"][Math.floor(r() * 4)], r);
  for (let i = 0; i < 260; i++) { const x = r() * 2000, y = 470 + r() * 34; grass += `M${n(x)} ${n(y)}q${n(r() * 6 - 3)}-10 ${n(r() * 14 - 7)}-${n(12 + r() * 16)}`; }
  for (let j = 0; j < 5; j++) {
    let d = `M-10 ${520 + j * 27}`;
    for (let x = -10; x < 2010; x += 64) d += `q16 ${n(-6 - r() * 5)} 32 0t32 0`;
    water += `<path d="${d}" fill="none" stroke="#ff9dcb" stroke-width="7"/><path d="${d}" transform="translate(0 4)" fill="none" stroke="${INK}" stroke-width="1.800"/>`;
  }
  let bars = "";
  for (let x = 0; x <= 2000; x += 50) {
    bars += `M${x} ${GROUND + 6}V500M${x - 7} 512L${x} 488L${x + 7} 512`;
    if (x % 100 === 0) bars += `M${x + 25} 632C${x + 6} 616 ${x + 6} 590 ${x + 25} 580C${x + 40} 574 ${x + 40} 594 ${x + 29} 592M${x + 25} 532C${x + 6} 546 ${x + 6} 570 ${x + 25} 580`;
    else bars += `M${x + 25} 632C${x + 44} 616 ${x + 44} 590 ${x + 25} 580C${x + 10} 574 ${x + 10} 594 ${x + 21} 592M${x + 25} 532C${x + 44} 546 ${x + 44} 570 ${x + 25} 580`;
  }
  bars += `M0 532H2000M0 ${GROUND - 6}H2000`;
  fence = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${bars}" stroke="${INK}" stroke-width="10"/><path d="${bars}" stroke="#8fdcb4" stroke-width="5"/></g>`;
  const rows = [GROUND, 672, 722, 800, 922, 1110], at = (c: number, y: number) => 1000 + c * 150 * (0.5 + ((y - GROUND) / 470) * 1.7);
  for (let i = 0; i < rows.length - 1; i++) for (let c = -14; c < 14; c++) {
    const [a, b] = [rows[i], rows[i + 1]], dark = (i + c) & 1;
    if (at(c + 1, b) < -200 || at(c, b) > 2200) continue;
    tiles += `<path d="M${n(at(c, a))} ${a}L${n(at(c + 1, a))} ${a}L${n(at(c + 1, b))} ${b}L${n(at(c, b))} ${b}Z" fill="${dark ? "#f0479a" : "#ff9cc9"}" stroke="${INK}" stroke-width="2.200"/>`;
    if (dark) { const m = a + (b - a) * 0.47; tiles += rose((at(c, m) + at(c + 1, m)) / 2, m, (b - a) / 50); }
  }
  return svg("0 0 2000 1100", `
    <g class="clouds">${cloud(120, 330, 520, "#c9b3ea", 5)}${cloud(1320, 300, 600, "#b79be0", 9)}${cloud(560, 390, 480, "#fff3ea", 21)}${cloud(1060, 392, 420, "#e9d9f7", 33)}${cloud(-120, 400, 420, "#fff3ea", 41)}${cloud(1640, 396, 460, "#fff3ea", 52)}</g>
    <g>${trees}</g>
    <path d="M0 440C160 424 300 456 500 438S860 452 1040 436S1400 456 1600 438S1880 432 2000 444V540H0Z" fill="#a5dc7c" stroke="${INK}" stroke-width="2.500"/>
    <path d="${grass}" fill="none" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>
    <path d="M0 512C200 502 380 520 600 508S1000 520 1240 508S1700 518 2000 506V650H0Z" fill="#6f9bee" stroke="${INK}" stroke-width="2.500"/>${water}
    ${fence}<rect y="${GROUND}" width="2000" height="470" fill="#ff9cc9"/>${tiles}`);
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
