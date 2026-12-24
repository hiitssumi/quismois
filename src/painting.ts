// The scenery, painted stroke by stroke with a dry brush onto real canvases.
// Everything is seeded, so the same tree colour always gives the same painting.
import type { Theme } from "./theme.ts";

export const LAND = { w: 2000, h: 1100, ground: 640 };
type G = CanvasRenderingContext2D;
type XY = [number, number];

const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const ok = (l: number, c: number, h: number, a = 1) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(0)} / ${a})`;
const between = (a: number, b: number, k: number) => a + (((b - a + 540) % 360) - 180) * k;

function palette(t: Theme, night: boolean) {
  const { h, h2, c } = t, n = (day: number, dark: number) => (night ? dark : day);
  return {
    sky: [ok(n(0.3, 0.15), c * 1.1, h2), ok(n(0.38, 0.2), c * 1.35, between(h2, h, 0.3)), ok(n(0.48, 0.28), c * 1.45, between(h2, h, 0.6)), ok(n(0.6, 0.38), c * 1.3, h), ok(n(0.74, 0.5), c * 0.9, h)],
    white: ok(n(0.97, 0.9), c * 0.14, h), snow: ok(n(0.9, 0.78), c * 0.45, h), shade: ok(n(0.77, 0.55), c * 0.9, between(h, h2, 0.35)), deep: ok(n(0.6, 0.38), c * 1.2, between(h, h2, 0.6)),
    mist: ok(n(0.5, 0.3), c * 1.1, between(h, h2, 0.4)), pine: ok(n(0.36, 0.23), c * 0.95, h), dark: ok(n(0.23, 0.13), c * 0.6, h2),
    light: ok(n(0.57, 0.42), c * 1.35, h), warm: ok(0.86, 0.1, 78), window: "#ffd977",
  };
}

function brushes(g: G, r: () => number) {
  /** One dry stroke: a row of bristles, each with its own pressure, some of them missing. */
  const dry = (x: number, y: number, len: number, angle: number, w: number, color: string, alpha = 0.8, bend = 0) => {
    const ca = Math.cos(angle), sa = Math.sin(angle), count = Math.max(2, Math.round(w / 2));
    g.strokeStyle = color;
    for (let i = 0; i < count; i++) {
      if (r() < 0.14) continue;
      const o = ((i + 0.5) / count - 0.5) * w, a = r() * len * 0.18, b = len * (0.78 + r() * 0.3), at = (d: number, q: number): XY => [x + ca * d - sa * (o + q), y + sa * d + ca * (o + q)];
      g.globalAlpha = alpha * (0.45 + r() * 0.55);
      g.lineWidth = (w / count) * (0.6 + r() * 1.1);
      g.beginPath();
      g.moveTo(...at(a, 0));
      g.quadraticCurveTo(...at((a + b) / 2, bend), ...at(b, r() * 2 - 1));
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  /** Fills a shape with a base colour, then works over it with loose strokes kept inside the edges. */
  const block = (edge: XY[], base: string, colors: string[], count: number, size: number, angle: number, bend = 3) => {
    const xs = edge.map((p) => p[0]), ys = edge.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    g.save();
    g.beginPath();
    edge.forEach((p) => g.lineTo(...p));
    g.closePath();
    g.fillStyle = base; g.fill(); g.clip();
    for (let i = 0; i < count; i++) dry(x0 + r() * (x1 - x0) - size * 2, y0 + r() * (y1 - y0), size * (3 + r() * 6), angle + (r() - 0.5) * 0.24, size * (0.4 + r()), colors[Math.floor(r() * colors.length)], 0.5, (r() - 0.5) * bend * 6);
    g.restore();
  };
  const dot = (x: number, y: number, size: number, color: string, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.ellipse(x, y, size, size * (0.75 + r() * 0.4), r() * 3, 0, 7); g.fill(); g.globalAlpha = 1; };
  return { dry, block, dot };
}

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.lineCap = g.lineJoin = "round"; return [c, g] as const; };

export function paintSky(t: Theme, night: boolean) {
  const [c, g] = canvas(1400, 860), r = seeded(41), p = palette(t, night), { dry, dot } = brushes(g, r);
  const base = g.createLinearGradient(0, 0, 0, 640);
  p.sky.forEach((s, i) => base.addColorStop(i / 4, s));
  g.fillStyle = base; g.fillRect(0, 0, 1400, 860);
  for (let i = 0; i < 950; i++) {
    const y = r() * 700, k = Math.max(0, Math.min(4, Math.round((y / 640) * 4 + (r() - 0.5) * 1.7)));
    dry(r() * 1600 - 200, y, 90 + r() * 260, (r() - 0.5) * 0.2, 6 + r() * 26, p.sky[k], 0.34, (r() - 0.5) * 26);
  }
  // A drift of stars, flicked off the brush.
  for (let i = 0; i < 420; i++) {
    const loose = i % 3 === 0, x = loose ? r() * 1400 : 260 + (r() + r() + r()) * 370, y = loose ? r() * 420 : 20 + (x - 200) * 0.2 + (r() + r() - 1) * 170;
    dot(x, y, 0.7 + r() ** 4 * 3.6, i % 5 ? "#f6f1ff" : "#f8dfa6", night ? 0.95 : 0.6);
  }
  return c;
}

/** The one yardstick for the whole scene: how long a metre is where something stands, taken from the cottages.
    Anything placed on the snow is sized by this, so animals, trees and houses always agree. */
export const metre = (y: number) => Math.max(8, (y - 335) * 0.155);

export function paintLand(t: Theme, night: boolean) {
  const { w: W, h: H, ground: Y } = LAND, [c, g] = canvas(W, H), r = seeded(77), p = palette(t, night), { dry, block, dot } = brushes(g, r);
  const ridge = (y: number, a: number, f: number, o: number): XY[] => { const e: XY[] = [[-20, H], [-20, y]]; for (let x = 0; x <= W; x += 40) e.push([x, y + Math.sin(x * f + o) * a + Math.sin(x * f * 2.7 + o) * a * 0.3]); e.push([W + 20, H]); return e; };

  /** Snow-laden fir: dark drooping boughs, white laid on top, ink scratched back in. */
  const fir = (x: number, base: number, h: number, near = 1) => {
    dry(x, base + 4, h * 0.3, -Math.PI / 2, h * 0.04, p.dark, 1);
    const rows = Math.round(9 + h / 24);
    for (let i = 0; i < rows; i++) {
      const u = i / (rows - 1), y = base - h + h * 0.88 * u, half = h * 0.31 * (0.06 + 0.94 * u ** 0.85) * (0.85 + r() * 0.3);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
        const lean = 0.42 + r() * 0.5, a = s > 0 ? lean : Math.PI - lean, l = half * (0.55 + r() * 0.6);
        dry(x + s * r() * half * 0.25, y + r() * 8, l, a, h * 0.03 + 3, k % 2 ? p.pine : p.dark, 0.95 * near, s * 5);
      }
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        const lean = 0.34 + r() * 0.42, a = s > 0 ? lean : Math.PI - lean;
        dry(x + s * half * r() * 0.4, y - 3 + r() * 5, half * (0.35 + r() * 0.5), a, h * 0.018 + 2, [p.white, p.snow, p.shade][k], 0.95 * near, s * 6);
      }
      g.strokeStyle = p.dark; g.lineWidth = 1.3;
      for (let k = 0; k < half / 5; k++) { const q = (r() * 2 - 1) * half * 0.9; g.globalAlpha = 0.7 * near; g.beginPath(); g.moveTo(x + q, y + Math.abs(q) * 0.5 + 4); g.lineTo(x + q * 1.05 + r() * 3, y + Math.abs(q) * 0.5 + 9 + r() * 9); g.stroke(); }
      g.globalAlpha = 1;
    }
  };
  /** Bare winter tree, every branch combed upward into a fan and edged with snow. */
  const fan = (x: number, base: number, h: number) => {
    const twig = (x0: number, y0: number, a: number, len: number, w: number, deep: number) => {
      const bend = Math.cos(a) * -0.16, mx = x0 + Math.cos(a) * len * 0.5, my = y0 + Math.sin(a) * len * 0.5, b = a + bend, x1 = mx + Math.cos(b) * len * 0.5, y1 = my + Math.sin(b) * len * 0.5;
      for (const [color, width, off] of [[p.dark, w, 0], [p.white, w * 0.45, -w * 0.35]] as const) { g.strokeStyle = color; g.lineWidth = Math.max(0.9, width); g.beginPath(); g.moveTo(x0 + off, y0 + off); g.quadraticCurveTo(mx + off, my + off, x1 + off, y1 + off); g.stroke(); }
      if (!deep) return;
      const n = deep > 3 ? 4 : 3;
      for (let i = 0; i < n; i++) twig(x1, y1, b + ((i + 0.5) / n - 0.5) * (deep > 3 ? 1.5 : 0.72) + (r() - 0.5) * 0.12, len * (0.66 + r() * 0.16), w * 0.56, deep - 1);
    };
    twig(x, base, -Math.PI / 2 + (r() - 0.5) * 0.1, h * 0.3, h * 0.045, 4);
  };
  const glow = (x: number, y: number, size: number, alpha: number) => { const k = g.createRadialGradient(x, y, 0, x, y, size); k.addColorStop(0, `rgba(255,205,110,${alpha})`); k.addColorStop(1, "rgba(255,205,110,0)"); g.fillStyle = k; g.fillRect(x - size, y - size, size * 2, size * 2); };
  /** Crooked little house under too much snow, with dotted smoke. */
  const house = (x: number, y: number, k: number, wall: string, tower: boolean) => {
    const q = (px: number, py: number): XY => [x + px * k, y + py * k];
    if (night) glow(x, y - 20 * k, 190 * k, 0.4);
    if (tower) { block([q(-74, 0), q(-72, -118), q(-34, -120), q(-34, 0)], wall, [p.dark, wall], 24, 5, Math.PI / 2, 0); block([q(-84, -112), q(-50, -206), q(-24, -114), q(-54, -122)], p.snow, [p.white, p.shade], 26, 6, 1.9); }
    block([q(-46, 0), q(-48, -58), q(0, -112), q(50, -56), q(48, 0)], wall, [p.dark, wall, wall], 40, 5, Math.PI / 2, 0);
    block([q(46, 0), q(48, -42), q(104, -40), q(102, 0)], wall, [p.dark, wall], 24, 5, Math.PI / 2, 0);
    block([q(-68, -38), q(-40, -84), q(-2, -134), q(38, -96), q(70, -40), q(56, -34), q(0, -100), q(-52, -32)], p.white, [p.white, p.snow, p.shade], 44, 7, 0.9);
    block([q(34, -46), q(46, -76), q(100, -74), q(118, -36), q(106, -30)], p.white, [p.white, p.snow, p.shade], 28, 7, 0.1);
    for (const [wx, wy, ww, wh] of [[-26, -38, 18, 24], [6, -38, 18, 24], [-9, -78, 16, 20], [62, -28, 14, 16], [82, -28, 12, 16], ...(tower ? [[-60, -90, 12, 22]] : [])]) {
      if (night) glow(...q(wx + ww / 2, wy + wh / 2), 30 * k, 0.55);
      block([q(wx, wy), q(wx + ww, wy + 1), q(wx + ww - 1, wy + wh), q(wx + 1, wy + wh)], p.window, ["#fff0b8", "#f4b84e"], 6, 5, 0.3);
      g.strokeStyle = p.dark; g.lineWidth = 2 * k; g.beginPath(); g.rect(...q(wx, wy), ww * k, wh * k); g.moveTo(...q(wx + ww / 2, wy)); g.lineTo(...q(wx + ww / 2, wy + wh)); g.moveTo(...q(wx, wy + wh / 2)); g.lineTo(...q(wx + ww, wy + wh / 2)); g.stroke();
    }
    if (!tower) { block([q(18, -94), q(18, -134), q(32, -134), q(32, -80)], p.dark, [wall], 6, 4, 1.5); for (let i = 0; i < 90; i++) { const u = i / 90; dot(...q(25 + Math.sin(u * 11) * (6 + u * 24) + (r() - 0.5) * 12, -140 - u * 190), 1 + r() * 2.2, p.snow, 0.75 * (1 - u * 0.6)); } }
  };

  // Far woods, scumbled in and left soft.
  for (let i = 0; i < 620; i++) { const x = r() * W, top = 60 + 70 * Math.abs(Math.sin(x * 0.0061 + 1)) + 46 * Math.abs(Math.sin(x * 0.019)); dry(x, 440 - r() * 30, top * (0.5 + r() * 0.6), -Math.PI / 2 + (r() - 0.5) * 0.3, 10 + r() * 14, i % 4 ? p.mist : p.pine, 0.32, 5); }
  block(ridge(428, 16, 0.004, 1), p.shade, [p.deep, p.shade, p.snow], 260, 13, 0.02);
  for (let i = 0; i < 24; i++) fir(i * 86 + r() * 50, 446 + r() * 12, 84 + r() * 92, 0.85);
  block(ridge(474, 14, 0.0052, 3), p.snow, [p.shade, p.snow, p.white, p.deep], 420, 13, -0.03);
  house(655, 505, 0.86, ok(0.42, 0.09, 30), true);
  house(1318, 510, 0.94, ok(0.33, 0.05, 45), false);
  house(915, 494, 0.56, ok(0.45, 0.08, 60), false);
  for (const [x, y, h] of [[40, 560, 300], [230, 540, 230], [390, 566, 330], [560, 560, 236], [775, 520, 150], [1090, 514, 156], [1190, 528, 190], [1465, 560, 330], [1640, 552, 250], [1800, 566, 340], [1960, 556, 270]]) fir(x, y, h);
  for (const [x, y, h] of [[500, 574, 290], [1402, 566, 230], [1560, 582, 330], [130, 580, 330], [1720, 584, 290]]) fan(x, y, h);
  block(ridge(556, 9, 0.006, 5), p.snow, [p.white, p.snow, p.shade, p.snow], 420, 14, 0.02);

  // A frozen pond that holds the light of the village.
  const pond: XY[] = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [1000 + Math.cos(a) * (330 + Math.sin(i * 2.3) * 16), 594 + Math.sin(a) * 25]; });
  block(pond, p.deep, [p.deep, p.sky[2], p.light], 130, 9, 0);
  for (let i = 0; i < 26; i++) dry(720 + r() * 520, 578 + r() * 32, 30 + r() * 90, 0, 3, i % 3 ? p.snow : p.warm, 0.7);
  g.strokeStyle = p.dark;
  for (let i = 0; i < 150; i++) { const x = r() * W, y = 566 + r() * 56; g.globalAlpha = 0.75; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1, y - 9, x + r() * 12 - 6, y - 12 - r() * 12); g.stroke(); }
  g.globalAlpha = 1;

  // Open snow in the clearing: long sweeps that get broader as they come nearer.
  g.fillStyle = p.snow; g.fillRect(0, Y - 26, W, H);
  for (let i = 0; i < 1500; i++) {
    const u = r() ** 0.8, y = Y - 30 + u * (H - Y + 40), hump = Math.sin(r() * 0.4 + y * 0.045 + Math.sin(i) * 0.5);
    dry(r() * (W + 400) - 300, y, 90 + u * 320 * (0.4 + r()), (r() - 0.5) * 0.09, 6 + u * 24, hump > 0.35 ? p.white : hump < -0.55 ? p.shade : p.snow, 0.5, (r() - 0.5) * (10 + u * 34));
  }
  // Drifts: a bright crest with a cool hollow brushed in under it.
  for (const [x, y, w] of [[260, 716, 420], [760, 700, 260], [1330, 726, 330], [1760, 760, 460], [520, 828, 480], [1560, 884, 560], [180, 960, 560], [980, 990, 620]]) {
    const rise = w * 0.07;
    for (let i = 0; i < 46; i++) { const q = r(), at = x - w / 2 + q * w * 0.86; dry(at, y + 6 - Math.sin(q * Math.PI) * rise * 0.5 + r() ** 1.6 * rise * 1.5, w * (0.14 + r() * 0.2), (q - 0.5) * 0.24, 7 + w * 0.016, i % 3 ? p.shade : p.deep, 0.3, -4); }
    for (let i = 0; i < 26; i++) { const q = r(), at = x - w / 2 + q * w * 0.86; dry(at, y - Math.sin(q * Math.PI) * rise - r() * 6, w * (0.12 + r() * 0.2), (q - 0.5) * 0.26, 6 + w * 0.012, p.white, 0.75, -5); }
  }
  // Tracks: something small has been round to look.
  const tracks = (pts: XY[], n: number, paw: number) => { for (let i = 0; i < n; i++) { const u = i / n, v = 1 - u, x = v * v * pts[0][0] + 2 * u * v * pts[1][0] + u * u * pts[2][0], y = v * v * pts[0][1] + 2 * u * v * pts[1][1] + u * u * pts[2][1], k = paw * (0.55 + ((y - Y) / 460) * 1.3), sx = i % 2 ? k * 1.6 : -k * 1.6; g.globalAlpha = 0.75; g.fillStyle = p.deep; g.beginPath(); g.ellipse(x + sx, y, k, k * 0.5, 0.2, 0, 7); g.fill(); g.globalAlpha = 0.9; g.fillStyle = p.white; g.beginPath(); g.ellipse(x + sx, y + k * 0.62, k * 0.9, k * 0.2, 0, 0, 7); g.fill(); g.globalAlpha = 1; } };
  tracks([[560, 1090], [640, 850], [600, 664]], 26, 7);
  tracks([[1420, 1090], [1300, 880], [1345, 672]], 24, 6);
  tracks([[700, 1090], [820, 1010], [1060, 1096]], 13, 8);
  // Dry grass and twigs that the snow has not quite covered.
  for (let i = 0; i < 46; i++) {
    const x = r() * W, u = r(), y = 664 + u * 420, k = 10 + u * 26;
    g.strokeStyle = i % 3 ? p.pine : "oklch(0.52 0.07 65)";
    for (let j = 0; j < 7; j++) { const a = -1.57 + (r() - 0.5) * 1.3, l = k * (0.6 + r() * 0.7); g.globalAlpha = 0.85; g.lineWidth = 1 + u * 1.2; g.beginPath(); g.moveTo(x + j * 2 - 6, y); g.quadraticCurveTo(x + j * 2 - 6, y - l * 0.6, x + j * 2 - 6 + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1;
    dry(x - k, y + 2, k * 2, 0, 4 + u * 5, p.white, 0.9, 3);
  }
  // Saplings, toadstools and holly berries round the clearing.
  for (const [x, y, h] of [[646, 722, 92], [1286, 704, 84], [90, 790, 250], [1424, 812, 190], [600, 884, 150], [1700, 850, 300], [330, 900, 250], [1940, 900, 330]]) { for (let i = 0; i < 12; i++) dry(x - h * 0.36 + r() * h * 0.2, y + r() * h * 0.08, h * (0.3 + r() * 0.35), 0.03, 6, p.deep, 0.32, 3); fir(x, y, h); for (let i = 0; i < 7; i++) dry(x - h * 0.3, y + 2 + r() * 7, h * 0.6, 0, 6, p.white, 0.7, -3); }
  for (const [x, y, k] of [[706, 772, 0.5], [719, 777, 0.36], [1344, 771, 0.42], [1360, 777, 0.58], [1375, 772, 0.36], [560, 960, 0.8], [584, 968, 0.56]]) {
    block([[x - 5 * k, y], [x - 4 * k, y - 20 * k], [x + 4 * k, y - 20 * k], [x + 6 * k, y]], "#f3ead8", [p.shade], 4, 4 * k, 1.5);
    block([[x - 17 * k, y - 17 * k], [x - 13 * k, y - 28 * k], [x, y - 35 * k], [x + 13 * k, y - 28 * k], [x + 17 * k, y - 17 * k], [x, y - 14 * k]], "#b8301f", ["#8e1f1a", "#d1503a"], 10, 4 * k, 0.2);
    for (const [dx, dy] of [[-8, -24], [1, -29], [8, -22], [-1, -20]]) dot(x + dx * k, y + dy * k, 2.1 * k, "#f8efdc");
    dry(x - 14 * k, y + 2, 28 * k, 0, 6 * k, p.white, 0.95, 2);
  }
  if (night) for (let i = 0; i < 110; i++) { const a = r() * 6.3, d = 0.75 + r() * 0.45; dry(1000 + Math.cos(a) * 420 * d - 40, 800 + Math.sin(a) * 130 * d, 40 + r() * 100, 0.02, 9, p.warm, 0.26, 4); }
  return c;
}

/** Linen: crossing threads of uneven thickness, plus the odd fleck. */
export function weave() {
  const s = 256, [c, g] = canvas(s, s), r = seeded(9), d = g.createImageData(s, s), warp = Array.from({ length: s / 4 }, r), weft = Array.from({ length: s / 4 }, r);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const i = (y * s + x) * 4, cx = x >> 2, cy = y >> 2, over = (cx + cy) & 1, u = ((over ? y : x) % 4) / 3, round = Math.sin(u * Math.PI), v = 128 + (round - 0.55) * 64 + ((over ? weft[cy] : warp[cx]) - 0.5) * 48 + (r() - 0.5) * 34;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return `url(${c.toDataURL()})`;
}

/** Old film: clumped noise with specks of dust. */
export function filmStatic() {
  const s = 256, [c, g] = canvas(s, s), d = g.createImageData(s, s);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() ** 2.4 * 120; }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? "#ffffffc0" : "#000000a0"; g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 0.8 + Math.random() * 1.2, 0.8, 0, 0, 7); g.fill(); }
  return `url(${c.toDataURL()})`;
}

/** Four needle sprays in one picture, each bled in wet and then flicked over with a fine brush. Grey, so it can be tinted. */
export function sprays() {
  const s = 256, [c, g] = canvas(s * 2, s * 2), r = seeded(23);
  for (let n = 0; n < 4; n++) {
    g.save();
    g.beginPath(); g.rect((n & 1) * s, (n >> 1) * s, s, s); g.clip();
    g.translate((n & 1) * s + s / 2, (n >> 1) * s + s - 4);
    const bend = (r() - 0.5) * 46, spine = (u: number): XY => [bend * u * u, -u * (s - 34)];
    for (let i = 0; i < 26; i++) { const u = r() * 0.8, [x, y] = spine(u), w = 15 + (1 - u) * 24; g.globalAlpha = 0.2 + r() * 0.3; g.fillStyle = ["#8c8c8c", "#a8a8a8", "#707070"][i % 3]; g.beginPath(); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, q = w * (0.7 + r() * 0.55); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.1); } g.fill(); }
    for (let i = 0; i < 230; i++) {
      const u = r() ** 0.85, [x, y] = spine(u), side = i & 1 ? 1 : -1, len = (30 + 62 * (1 - u * 0.75)) * (0.6 + r() * 0.6), a = -Math.PI / 2 + side * (0.42 + r() * 0.62) * (1 - u * 0.45), v = Math.floor(95 + r() * 160);
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, nx = -Math.sin(a) * (1.3 + r() * 1.9), ny = Math.cos(a) * (1.3 + r() * 1.9);
      g.globalAlpha = 0.6 + r() * 0.4; g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2 + nx * 2, (y + ey) / 2 + ny * 2 + 4, ex, ey); g.quadraticCurveTo((x + ex) / 2 - nx, (y + ey) / 2 - ny + 4, x, y); g.fill();
    }
    g.restore();
  }
  g.globalAlpha = 1;
  return c;
}

/** The shadow of the drum, brushed onto the snow in rings. */
export function shadowWash() {
  const [c, g] = canvas(512, 512), r = seeded(5), soft = g.createRadialGradient(256, 256, 130, 256, 256, 215);
  soft.addColorStop(0, "#1c245088"); soft.addColorStop(0.45, "#1c245044"); soft.addColorStop(1, "#1c245000");
  g.fillStyle = soft; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#1c2450";
  for (let i = 0; i < 90; i++) { const d = 140 + r() * 60, a = r() * 6.3; g.globalAlpha = 0.05; g.lineWidth = 10 + r() * 18; g.beginPath(); g.arc(256, 256, d, a, a + 0.15 + r() * 0.3); g.stroke(); }
  return c;
}

/** A sleepy watercolour moon: stained washes inside an ink line, in a halo with a torn, bled edge. */
export function paintMoon(awake: boolean) {
  const S = 560, M = S / 2, R = 172, [c, g] = canvas(S, S), r = seeded(19), d = g.createImageData(S, S);
  const grid = Array.from({ length: 4096 }, r), at = (x: number, y: number) => grid[((y & 63) << 6) | (x & 63)], ease = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  const fbm = (x: number, y: number) => noise(x, y) * 0.52 + noise(x * 2.1 + 9, y * 2.1) * 0.28 + noise(x * 4.7, y * 4.7 + 5) * 0.2;
  const step = (a: number, b: number, v: number) => ease(Math.max(0, Math.min(1, (v - a) / (b - a))));
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x - M) / R, dy = (y - M) / R, dist = Math.hypot(dx, dy), i = (y * S + x) * 4, wash = fbm(x / 62, y / 62), speck = r() - 0.5;
    let rgb: number[], a = 1;
    if (dist < 1) {
      rgb = mix([249, 242, 205], [226, 215, 132], step(0.1, 1, dx * 0.7 + dy * 0.3 + wash * 0.6));
      rgb = mix(rgb, [132, 186, 180], step(0.2, 1, -dx * 0.55 + dy * 0.2 + dist * 0.45 + (wash - 0.5) * 1.1) * 0.85);
      rgb = mix(rgb, [184, 160, 196], step(0.5, 1.2, dy * 0.8 + dist * 0.3 + (wash - 0.5)) * 0.5);
      rgb = mix(rgb, [255, 254, 244], step(0.55, 0.05, Math.hypot(dx + 0.25, dy + 0.42) + (wash - 0.5) * 0.7));
      // Ochre stains that dried with a darker rim.
      const stain = fbm(x / 30 + 20, y / 30 + 3);
      if (dist > 0.3) rgb = mix(rgb, [204, 170, 104], step(0.6, 0.63, stain) * 0.55 + Math.max(0, 1 - Math.abs(stain - 0.615) * 60) * 0.3);
      rgb = mix(rgb, [150, 140, 110], step(0.9, 1, dist) * 0.35).map((v) => v + speck * 20);
    } else {
      const far = (dist - 1) * R, torn = 34 + (fbm(x / 46 + 40, y / 46) - 0.45) * 92, bloom = step(torn + 13, torn - 9, far);
      rgb = mix([240, 226, 150], [255, 253, 240], bloom);
      a = Math.max(bloom * (0.97 - far / 150), step(106, 4, far) * 0.55) * (0.85 + wash * 0.3) + speck * 0.12 * step(106, 60, far);
    }
    d.data.set([rgb[0], rgb[1], rgb[2], Math.max(0, Math.min(1, a)) * 255], i);
  }
  g.putImageData(d, 0, 0);

  // Crater rays, scratched out with something sharp.
  g.save();
  g.beginPath(); g.arc(M, M, R - 3, 0, 7); g.clip();
  g.strokeStyle = "#fffdf0";
  for (const [x, y, n, l] of [[-82, 62, 11, 62], [112, -92, 9, 40]]) for (let i = 0; i < n; i++) { const t = (i / n) * 6.283 + r() * 0.3, q = l * (0.6 + r() * 0.7); g.globalAlpha = 0.75; g.lineWidth = 1.4 + r() * 2.4; g.beginPath(); g.moveTo(M + x + Math.cos(t) * 7, M + y + Math.sin(t) * 7); g.quadraticCurveTo(M + x + Math.cos(t + 0.16) * q * 0.6, M + y + Math.sin(t + 0.16) * q * 0.6, M + x + Math.cos(t) * q, M + y + Math.sin(t) * q); g.stroke(); }
  g.restore();

  // A pool of paint: pale in the middle, darker where it dried at the edge.
  const pool = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
    for (let k = 0; k < 7; k++) { g.globalAlpha = alpha / 5; g.fillStyle = color; g.beginPath(); for (let i = 0; i <= 22; i++) { const t = (i / 22) * 6.283, q = 0.9 + r() * 0.16; g.lineTo(x + Math.cos(t) * rx * q, y + Math.sin(t) * ry * q); } g.fill(); }
    g.globalAlpha = alpha * 0.55; g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.stroke();
  };
  g.save();
  g.translate(M + 4, M + 14);
  g.rotate(-0.36);
  pool(-86, 58, 25, 23, "#b9522f", 0.8); pool(92, 52, 26, 24, "#b9522f", 0.8);
  for (const s of [-1, 1]) {
    const x = s * 56;
    pool(x, 2, 34, 25, "#8c5a9c", 0.5); pool(x + s * 3, 8, 23, 13, "#6d3f82", 0.45);
    g.globalAlpha = 0.9; g.strokeStyle = "#3d3450"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x - s * 38, -4); g.quadraticCurveTo(x - s * 22, -44, x + s * 34, -18); g.stroke();
    if (awake) {
      g.globalAlpha = 1; g.fillStyle = "#f6f0c8"; g.beginPath(); g.ellipse(x, 6, 21, 13, 0, 0, 7); g.fill();
      g.fillStyle = "#b3a92e"; g.beginPath(); g.arc(x, 6, 11.5, 0, 7); g.fill();
      g.fillStyle = "#221a33"; g.beginPath(); g.arc(x, 6, 6, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 4, 1, 3, 0, 7); g.fill();
      g.lineWidth = 4; g.strokeStyle = "#2b213d"; g.beginPath(); g.ellipse(x, 6, 22, 14, 0, Math.PI, 0); g.stroke();
    } else {
      g.strokeStyle = "#2b213d"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 23, 5); g.quadraticCurveTo(x, 23, x + 23, 5); g.stroke();
      g.lineWidth = 3.4; for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5, lx = x + u * 40, ly = 14 - u * u * 30; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + u * 11, ly + 11); g.stroke(); }
    }
  }
  g.globalAlpha = 0.9; g.strokeStyle = "#3d3450"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-19, -12); g.quadraticCurveTo(-14, 26, -9, 46); g.quadraticCurveTo(1, 54, 10, 45); g.stroke();
  pool(1, 40, 11, 8, "#c98a9a", 0.45);
  g.globalAlpha = 0.95; g.fillStyle = "#4a2340";
  g.beginPath(); g.moveTo(-18, 76); g.quadraticCurveTo(-7, 66, 0, 72); g.quadraticCurveTo(8, 66, 18, 76); g.quadraticCurveTo(0, awake ? 98 : 88, -18, 76); g.fill();
  // Freckles over the brow and cheeks.
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; g.globalAlpha = 0.5 + r() * 0.3; g.fillStyle = "#b98a45"; g.beginPath(); g.ellipse(s * (44 + r() * 66), i % 3 ? -48 - r() * 42 : 34 + r() * 22, 1.5 + r() * 5, 1.4 + r() * 3.6, r() * 3, 0, 7); g.fill(); }
  g.restore();

  // The ink line, gone round twice and not quite meeting.
  g.strokeStyle = "#2b2740";
  for (const [w, off, a] of [[3.2, 0, 0.9], [1.4, 3, 0.6]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 90; i++) { const t = 0.5 + off + (i / 90) * 6.2, q = R + Math.sin(t * 5 + off) * 1.6 + Math.sin(t * 13) * 0.9; g.lineTo(M + Math.cos(t) * q, M + Math.sin(t) * q); } g.stroke(); }
  g.globalAlpha = 1;
  return c;
}
