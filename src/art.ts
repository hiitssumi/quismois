// Ink drawings: scrollwork, creatures and scenery, all generated as SVG text.
// Nothing here ever contains words typed by a visitor.

export const INK = "#1f1830";
const n = (v: number) => v.toFixed(1);

type P = [number, number, number];
/** A limb: a smooth line through the points, each with its own thickness. */
export function bone(p: P[]) {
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

/** One jointed leg part-way through a gallop. `p` runs 0 to 1: reach, push back, fold, swing forward. */
export function leg(x: number, y: number, p: number, thigh: number, shin: number, w: number): P[] {
  const t = p * Math.PI * 2, swing = 0.08 + 0.92 * Math.cos(t), fold = 0.18 + 1.45 * Math.max(0, -Math.sin(t + 0.25)), low = swing - fold;
  const kx = x + Math.sin(swing) * thigh, ky = y + Math.cos(swing) * thigh, fx = kx + Math.sin(low) * shin, fy = ky + Math.cos(low) * shin;
  return [[x, y, w], [kx, ky, w * 0.5], [fx, fy, w * 0.3], [fx + Math.cos(low) * 5, fy + 2, w * 0.3]];
}
/** Eight drawings shown one after another, like a flick book. */
export const gallop = (draw: (p: number) => string) => `<g class="flick">${Array.from({ length: 8 }, (_, i) => `<g class="step${i ? "" : " on"}">${draw(i / 8)}</g>`).join("")}</g>`;

/** A long-necked paper deer from an old Christmas card. `flat` has an ink line printed slightly off; `sleigh` wears a harness. */
export function stag(fill: string, antlers = true, style: "flat" | "sleigh" = "flat", horns = fill) {
  const line = INK, flat = style === "flat";
  const slim = (x: number, y: number, p: number, w: number) => { const [a, b, c, d] = leg(x, y, p, 48, 58, w); return bone([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w * 0.66], [b[0], b[1], 4.2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, 2.8], [c[0], c[1], 2.3], [d[0], d[1], 1.7]]); };
  const print = (d: string) => !flat ? `<path d="${d}"/>` : `<path d="${d}"/><path d="${d}" transform="translate(2.2 1.8)" fill="none" stroke="${line}" stroke-width="1.7"/>`;
  const body = "M36 84C38 69 52 64 72 68C104 74 134 74 150 62C164 50 167 20 168-4C168-18 176-28 188-26C199-23 212-14 226-8C231-5 230 1 223 2C212 3 202 4 195 9C189 30 196 56 193 78C189 99 172 108 152 105C122 100 100 92 82 104C68 115 48 114 40 103C35 97 34 91 36 84Z";
  const horn = (p: P[]) => bone(p);
  return `<g fill="${fill}" stroke-linejoin="round" stroke-linecap="round">
    <g opacity="0.820">${gallop((p) => print(slim(72, 94, p + 0.65, 13)) + print(slim(160, 92, p + 0.13, 11)))}</g>
    ${antlers ? `<g fill="${horns}">${print([horn([[181, -23, 3.4], [166, -48, 3.2], [158, -80, 2.4], [170, -118, 0.7]]), horn([[167, -46, 2.6], [150, -58, 2], [142, -82, 0.6]]), horn([[159, -74, 2.2], [146, -88, 1.6], [143, -110, 0.6]]), horn([[159, -84, 2], [174, -92, 1.4], [181, -108, 0.6]]),
      horn([[187, -24, 3.2], [199, -48, 3], [214, -74, 2.3], [210, -112, 0.7]]), horn([[200, -50, 2.4], [215, -54, 1.8], [228, -72, 0.6]]), horn([[212, -70, 2], [228, -80, 1.5], [234, -100, 0.6]]), horn([[213, -82, 1.8], [200, -92, 1.3], [196, -108, 0.6]])].join(""))}</g>` : ""}
    ${print("M40 88C27 81 20 67 25 50C36 57 44 69 48 82Z")}${print("M184-24C184-36 191-48 201-54C204-42 200-31 192-22Z")}
    ${gallop((p) => print(slim(54, 92, p + 0.52, 13)) + print(slim(174, 90, p, 12)))}
    ${print(body)}
    ${print("M173-20C160-25 150-36 147-50C162-47 175-37 181-25Z")}
    <path fill="none" stroke="${line}" stroke-width="2.2" d="M190-10q6-5 12-0.5M209-1q6 1 10-2"/><circle cx="226" cy="-5" r="3" fill="${line}"/></g>
    ${style === "sleigh" ? `<path fill="none" stroke="#c3261f" stroke-width="7" stroke-linecap="round" d="M158 56Q176 68 194 60M118 72Q124 88 119 102"/><circle cx="180" cy="67" r="6" fill="#f0bd4a"/>` : ""}`;
}
export const deer = (...of: Parameters<typeof stag>) => svg("-46 -128 330 336", stag(...of));

/** A glowing fawn on tiptoe, like a photograph dyed pink. */
export const fawn = svg("-14 -30 230 262", `<defs><linearGradient id="fawn" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#e0246c"/><stop offset="0.380" stop-color="#f06a9c"/><stop offset="0.720" stop-color="#fff1ee"/><stop offset="1" stop-color="#f4a3bf"/></linearGradient></defs>
  <g fill="#c81e5c">${[[[62, 120, 15], [56, 142, 10], [70, 168, 5], [62, 196, 3.6], [68, 224, 2.8]], [[138, 108, 11], [144, 140, 7], [142, 172, 4.4], [146, 198, 3.4], [144, 224, 2.8]]].map((l) => `<path d="${bone(l as P[])}"/>`).join("")}</g>
  <g fill="url(#fawn)" stroke="#d61f62" stroke-width="2.6" stroke-linejoin="round">
  ${[[[46, 108, 24], [36, 140, 13], [44, 168, 6.5], [32, 196, 4.4], [40, 226, 3.2]], [[128, 100, 15], [128, 138, 8], [126, 172, 5], [128, 200, 3.8], [124, 228, 3.2]]].map((l) => `<path d="${bone(l as P[])}"/>`).join("")}
  <path d="M22 116C16 82 46 60 82 62C106 64 124 66 134 50C140 40 140 32 140 24L170 30C166 58 158 74 154 92C150 112 136 122 120 118C100 112 80 116 66 130C46 140 26 134 22 116Z"/></g>
  <path fill="#f7a9c4" d="M34 116C40 100 60 96 74 106C66 120 54 130 42 130Z" opacity="0.7"/>
  <g stroke="#d61f62" stroke-width="2.6" stroke-linejoin="round"><path fill="#f6c3d2" d="M138 10C122 6 110-6 108-22C126-20 142-10 148 4ZM164 6C168-10 178-22 192-26C194-8 186 8 172 16Z"/><path fill="#ffe3e4" d="M132 18C132 4 144-2 156 0C170 2 177 12 174 26C171 42 164 54 155 55C145 53 133 36 132 18Z"/></g>
  <g fill="#e0246c" opacity="0.550"><path d="M142 3C150-1 162 0 168 5C160 12 158 24 156 34C152 22 150 12 142 3Z"/></g>
  <g fill="#3a0d2c"><ellipse class="eye" cx="142" cy="24" rx="4" ry="5.2"/><ellipse class="eye" cx="167" cy="27" rx="3.6" ry="5"/><path d="M149 47h11l-5 6z"/></g>
  <g fill="#fff"><circle cx="143.5" cy="22" r="1.4"/><circle cx="168" cy="25" r="1.3"/><circle cx="44" cy="82" r="3.4"/><circle cx="58" cy="76" r="2.8"/><circle cx="72" cy="82" r="3.4"/><circle cx="54" cy="92" r="2.6"/><circle cx="88" cy="76" r="2.8"/><circle cx="100" cy="84" r="2.4"/><circle cx="36" cy="94" r="2.4"/></g>`);

export const cat = (() => {
  const near = `<path stroke-width="14" d="M100 114C80 128 58 142 36 149"/><path stroke-width="13" d="M184 98C204 101 220 110 242 109"/>`, far = `<path stroke-width="12" d="M88 102C66 112 44 122 20 126"/><path stroke-width="11" d="M188 88C206 86 220 91 236 90"/>`;
  const tail = `<path class="tail" stroke-width="9" d="M194 82C222 76 236 50 230 26C226 8 206 12 212 26"/>`;
  const trunk = `<path d="M66 82C90 72 118 86 146 78C170 69 198 66 206 82C212 99 196 110 176 111C150 113 128 124 108 129C84 131 66 112 66 82Z"/>`;
  const head = `<path d="M31 75C38 53 86 51 95 75C87 98 40 99 31 75Z"/><path d="M40 68L36 36L59 57Z"/><path d="M69 56L90 36L88 69Z"/>`;
  const star = (x: number, y: number, r: number, turn: number) => `<path class="star" d="${Array.from({ length: 5 }, (_, i) => { const a = turn + (i / 5) * Math.PI * 2; return `M${x} ${y}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join("")}"/>`;
  const ruff = [[34, 104], [57, 119], [82, 118], [106, 102]], whiskers = [[4, 66], [1, 79], [6, 92], [121, 61], [126, 74], [119, 87]];
  return svg("-6 -14 262 176", `
  <g class="edge">${far}${tail}${near}${trunk}${head}</g>
  <g class="fur"><g stroke="#544a60">${far}</g>${tail}${trunk}${near}</g>
  <path d="M120 92q16-5 32-3M128 100q18-6 38-4M150 84q20-8 42-3M166 104q14-1 26-8M112 112q14-8 30-9M84 122q-14 9-28 15M202 104q14 5 26 5" fill="none" stroke="#9a8fae" stroke-width="1.300" stroke-linecap="round" opacity=".75"/>
  <g class="wings" stroke="#d9728f" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"><path class="wing" fill="#f9cfdbe0" d="M126 84C100 62 94 20 114 12C136 6 146 46 136 84Z"/><path class="wing" fill="#f4a9c0e8" d="M130 86C130 56 158 20 180 24C194 30 184 42 188 50C184 60 176 60 178 70C166 86 146 92 130 86Z"/>
  <path class="wing" fill="none" stroke-width="1.100" d="M133 84C140 64 156 42 178 32M135 85C148 72 164 62 184 52M137 86C150 80 162 76 175 70"/></g>
  <path fill="#e2607c" stroke="#a93a58" stroke-width="1.500" stroke-linejoin="round" d="M36 84L34 104L48 98L57 119L68 101L82 118L88 98L106 102L95 82C80 98 52 100 36 84Z"/>
  <g fill="#8ea54e">${ruff.map(([x, y], i) => `<path d="M${x + (55 - x) * 0.42 + 4} ${y - 17}l4 6l-4 6l-4-6z" opacity="${i % 3 ? 1 : 0}"/>`).join("")}</g>
  <g fill="#3f55c9">${ruff.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>
  <g class="fur">${head}</g>
  <path d="M42 62L40 45L53 57ZM74 56L86 45L85 64Z" fill="#b58496"/>
  <path fill="#a9c266" stroke="#6f8438" stroke-width="1.500" stroke-linejoin="round" d="M50 58C58 53 70 53 78 57L82 -4Z"/><path fill="#e2607c" d="M58 54l6-9l5 8zM67 41l5-8l4 7l-4 7zM74 25l3-7l3 6l-3 6z"/><circle cx="82" cy="-5" r="5" fill="#f3cf62"/>
  <g class="eye"><path fill="#fff7d0" d="M41 71C46 65 55 69 58 77C51 80 43 78 41 71Z"/><path fill="#fff7d0" d="M85 71C80 65 71 69 68 77C75 80 83 78 85 71Z"/><path stroke="#1b1521" stroke-width="2.200" stroke-linecap="round" d="M50 70.500v6M76 70.500v6"/></g>
  <path d="M59.500 81h7l-3.500 4z" fill="#ef9aa9"/><path d="M63 85q-3 5-7 3M63 85q3 5 7 3" fill="none" stroke="#c9bdd6" stroke-width="1.300" stroke-linecap="round"/>
  <g stroke="#e4daf0" stroke-width="1.200" fill="#e4daf0">${whiskers.map(([x, y]) => `<path d="M${x < 60 ? 42 : 84} ${80 + (y - 78) * 0.18}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="2"/>`).join("")}</g>
  <g class="star" fill="#f08aa4">${heart(18, 40, 1, -0.2)}</g>
  <g stroke="#f08aa4" stroke-width="2.600" stroke-linecap="round" fill="none">${star(204, 146, 8, 0.3)}${star(150, 142, 6, 0.8)}${star(246, 62, 6, 0.1)}</g>`);
})();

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
