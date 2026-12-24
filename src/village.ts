// Little cut-paper cottages across the pond, in dusty browns, blues, pinks and purples, all iced over.
type G = CanvasRenderingContext2D;
type Dry = (x: number, y: number, len: number, angle: number, w: number, color: string, alpha?: number, bend?: number) => void;
type Snow = { white: string; snow: string; shade: string; dark: string; warm: string };

type Paint = [l: number, c: number, h: number];
type Cottage = { x: number; y: number; k: number; flip: 1 | -1; wall: Paint; gable: Paint; trim: Paint; roof: Paint; door: Paint; dormer?: boolean };

/** Where each cottage stands, how big it is, which way it faces, and its papers. */
export const HOUSES: Cottage[] = [
  { x: 648, y: 507, k: 0.84, flip: 1, wall: [0.5, 0.055, 258], gable: [0.64, 0.05, 250], trim: [0.36, 0.05, 40], roof: [0.33, 0.045, 45], door: [0.42, 0.07, 330] },
  { x: 915, y: 496, k: 0.76, flip: 1, wall: [0.43, 0.055, 42], gable: [0.68, 0.055, 12], trim: [0.38, 0.06, 28], roof: [0.31, 0.04, 330], door: [0.3, 0.04, 40] },
  { x: 1300, y: 508, k: 0.8, flip: -1, wall: [0.44, 0.06, 312], gable: [0.6, 0.055, 305], trim: [0.34, 0.05, 45], roof: [0.36, 0.05, 48], door: [0.62, 0.06, 10], dormer: true },
  { x: 1424, y: 520, k: 0.68, flip: 1, wall: [0.6, 0.06, 5], gable: [0.47, 0.055, 48], trim: [0.32, 0.04, 40], roof: [0.38, 0.05, 268], door: [0.34, 0.05, 290] },
];
/** The top of a cottage's chimney, where its smoke comes out. */
export const chimney = (h: Cottage) => ({ x: h.x + 39 * h.k * h.flip, y: h.y - 142 * h.k });

/** Drawn smaller than it is shown, which takes the hardness out of every line. */
const SOFT = 0.86;
/** The washes fade every colour, so each starts out richer than it ends up. */
const RICH = 1.45;

export function village(onto: G, r: () => number, p: Snow, brushes: (g: G, r: () => number) => { dry: Dry }, night: boolean) {
  const sheet = document.createElement("canvas");
  sheet.width = 208; sheet.height = 184;
  const g = sheet.getContext("2d", { willReadFrequently: true })!, { dry } = brushes(g, r), { dry: lay } = brushes(onto, r);
  g.lineCap = g.lineJoin = "round";
  g.fillStyle = p.shade; g.fillRect(0, 0, 1, 1);
  // Half the forest's own mist, half old rose-tinted paper.
  const paper = night ? [150, 134, 146] : [226, 211, 214], mist = Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3), (v, i) => v * 0.35 + paper[i] * 0.65);
  const tone = (l: number, c: number, h: number) => `oklch(${(night ? l * 0.8 : l).toFixed(3)} ${c} ${h})`;
  const iron = tone(0.42, 0.04, 35), ice = tone(0.9, 0.03, 240), glass = night ? "#f0bd7c" : "#dcb68c";

  /** A flat painted shape, worked over with dry strokes that stay inside it. */
  const fill = (d: string, base: string, strokes: string[] = [], count = 12, angle = Math.PI / 2) => {
    const path = new Path2D(d);
    g.save();
    g.fillStyle = base; g.fill(path); g.clip(path);
    const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number), y0 = Math.min(...n), x0 = -100;
    if (strokes.length) for (let i = 0; i < count * 5; i++) dry(x0 + r() * 200, y0 + r() * -y0, 14 + r() * 26, angle + (r() - 0.5) * 0.3, 3 + r() * 4, strokes[i % strokes.length], 0.34, (r() - 0.5) * 6);
    g.restore();
  };
  const line = (d: string, w = 1.6, color = iron) => { g.strokeStyle = color; g.lineWidth = w; g.stroke(new Path2D(d)); };

  /** Icicles hanging from an eave. */
  const icicles = (x0: number, y0: number, x1: number, y1: number, long = 11) => {
    const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 4.2));
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - 1, l = long * (0.3 + r() * 0.8);
      g.fillStyle = i % 2 ? ice : p.white;
      g.beginPath(); g.moveTo(x - 1.7, y); g.lineTo(x + 1.7, y); g.lineTo(x + 0.2, y + l); g.fill();
    }
  };
  /** A thick, lumpy ridge of snow lying along a line, sagging where it has begun to slide. */
  const drift = (points: number[][], thick: number) => {
    const at: number[][] = [];
    points.slice(1).forEach((b, i) => { const a = points[i], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let j = 0; j <= n; j++) at.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); });
    const under = at.map(([x, y]) => [x, y + thick * (0.45 + r() * 0.75)]).reverse(), over = at.map(([x, y]) => [x, y - thick * (0.25 + r() * 0.2)]);
    const shape = (off: number) => { g.beginPath(); [...over, ...under].forEach(([x, y]) => g.lineTo(x, y + off)); g.closePath(); g.fill(); };
    g.fillStyle = p.shade; shape(1.8);
    g.fillStyle = p.white; shape(0);
  };
  /** A lit window with curtains, bars and snow on its sill. */
  const pane = (x: number, y: number, w: number, h: number, glass: string, shape: "arch" | "round" = "arch") => {
    const m = x + w / 2, d = shape === "round" ? `M${x} ${y + w / 2}a${w / 2} ${w / 2} 0 1 0 ${w} 0a${w / 2} ${w / 2} 0 1 0 ${-w} 0Z`
      : `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`;
    if (night) { const s = Math.max(w, h) * 1.7, k = g.createRadialGradient(m, y + h / 2, 0, m, y + h / 2, s); k.addColorStop(0, "rgba(245,190,120,.13)"); k.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = k; g.fillRect(m - s, y + h / 2 - s, s * 2, s * 2); }
    const path = new Path2D(d);
    g.save(); g.fillStyle = glass; g.fill(path); g.clip(path);
    if (shape === "arch" && w > 7) { g.fillStyle = "#ecd3b4"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m, y); g.quadraticCurveTo(m + s * w * 0.1, y + h * 0.7, m + s * w * 0.42, y + h); g.lineTo(m, y + h); g.fill(); } }
    g.restore();
    line(d, 1.5);
    line(shape === "round" ? `M${m} ${y}V${y + w}M${x} ${y + w / 2}H${x + w}` : `M${m} ${y + 1}V${y + h}M${x} ${y + h * 0.55}H${x + w}`, 1.1);
    if (shape !== "round") { g.fillStyle = p.white; g.beginPath(); g.ellipse(m, y + h + 0.6, w * 0.72, 2.3, 0, 0, 7); g.fill(); }
  };
  const steps = (x: number, w: number) => { for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? p.shade : p.white; g.fillRect(x - w / 2 - i * 3, -6 + i * 3, w + i * 6, 3.4); } };

  const cottage = (c: Cottage) => {
    const [wall, gable, trim, tile, door] = [c.wall, c.gable, c.trim, c.roof, c.door].map((v) => tone(v[0], v[1] * RICH, v[2])), worn = (v: Paint, by: number) => tone(v[0] + by, v[1] * RICH, v[2]);
    fill("M30 -84L31 -134H47L49 -84Z", trim, [wall, worn(c.trim, 0.1)], 5); fill("M25 -132L26 -141H53L54 -131Z", worn(c.trim, 0.06)); drift([[25, -142], [54, -142]], 8);
    fill("M-2 0V-52H76L74 0Z", wall, [worn(c.wall, -0.08), worn(c.wall, 0.07)], 9, 1.2);
    const tiles = "M-22 -117L58 -114L87 -46L4 -45Z";
    fill(tiles, tile, [worn(c.roof, 0.07), worn(c.roof, -0.06)], 9, 0.9);
    g.save(); g.clip(new Path2D(tiles)); g.strokeStyle = worn(c.roof, -0.13); g.lineWidth = 1.7;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-24 + i * 9 + (j % 2) * 4.5, -110 + j * 11, 5, 0.1, 3.05); g.stroke(); }
    g.restore();
    fill("M-58 0L-57 -50L-26 -112L6 -50L7 0Z", gable, [worn(c.gable, -0.08), worn(c.gable, 0.06)], 9, 0.8);
    // Pencil scratches, as if the paper had been shaded before it was cut.
    g.save(); g.clip(new Path2D("M-57 0V-50L-26 -110L6 -50V-52H76L74 0Z")); g.lineWidth = 0.9;
    for (const [x, y, n] of [[-54, -8, 9], [-16, -66, 8], [-12, -10, 7], [62, -6, 6]]) for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + r() * 0.35; g.strokeStyle = worn(x > 0 ? c.wall : c.gable, -0.2); g.beginPath(); g.moveTo(x + i * 2.2, y + r() * 5); g.lineTo(x + i * 2.2 + 11 + r() * 5, y - 17 - r() * 9); g.stroke(); }
    g.restore();
    fill("M-26 -126L-69 -46L-58 -41L-26 -104L6 -41L17 -46Z", trim, [worn(c.trim, 0.08)], 4);
    if (c.dormer) { fill("M30 -62V-82L43 -98L56 -82V-62Z", gable, [worn(c.gable, -0.08)], 4); pane(38, -83, 11, 17, glass); drift([[27, -80], [43, -100], [59, -80]], 7); }
    // Most of the roof shows; the snow lies along the ridge and has slid to the eaves.
    drift([[-26, -122], [14, -119], [58, -116], [64, -103]], 15); drift([[-65, -50], [-45, -88], [-26, -123], [-7, -88], [13, -50]], 8);
    drift([[8, -49], [46, -50], [84, -49]], 6);
    icicles(10, -46, 86, -46, 12); icicles(-67, -45, -57, -50, 10); icicles(6, -48, 15, -45, 9);
    pane(-35, -86, 18, 18, glass, "round"); pane(-36, -48, 21, 32, glass); pane(55, -38, 13, 24, glass); pane(11, -38, 11, 24, glass);
    fill("M28 0V-24L32 -33L38 -36L44 -33L48 -24V0Z", door, [worn(c.door, -0.07)], 3); pane(33, -28, 10, 10, glass, "round"); steps(38, 20);
  };

  /** Lets a finished drawing go soft: edges creep, pigment pools and fades, and the forest's mist settles over it. */
  const soak = () => {
    const { width: w, height: h } = sheet, from = g.getImageData(0, 0, w, h), to = g.createImageData(w, h), a = from.data, b = to.data;
    const grid = Array.from({ length: 1024 }, r), at = (x: number, y: number) => grid[((y & 31) << 5) | (x & 31)], ease = (t: number) => t * t * (3 - 2 * t);
    const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, sx = Math.round(x + (noise(x / 7, y / 7) - 0.5) * 3.4), sy = Math.round(y + (noise(x / 7 + 11, y / 7 + 5) - 0.5) * 3.4);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const j = (sy * w + sx) * 4, wash = noise(x / 19 + 3, y / 15) * 0.65 + noise(x / 6, y / 6 + 9) * 0.35, veil = 0.04 + wash * 0.4, grain = (r() - 0.5) * 9;
      for (let k = 0; k < 3; k++) b[i + k] = a[j + k] + (mist[k] - a[j + k]) * veil + grain;
      b[i + 3] = a[j + 3] * (0.96 - Math.max(0, wash - 0.5) * 0.55);
    }
    g.putImageData(to, 0, 0);
  };

  for (const c of HOUSES) {
    // Windows leave a little colour on the snow.
    for (let i = 0; i < 16; i++) lay(c.x - 70 + r() * 110, c.y + 5 + r() * 20, 14 + r() * 30, 0.08, 5, i % 3 ? p.warm : tone(...c.gable), night ? 0.28 : 0.14, 2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, sheet.width, sheet.height);
    g.setTransform(SOFT * c.k * c.flip, 0, 0, SOFT * c.k, sheet.width / 2, sheet.height * 0.86);
    cottage(c);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    soak();
    const w = sheet.width / SOFT, h = sheet.height / SOFT;
    // Two damp impressions a hair apart, so no edge is quite sharp.
    onto.imageSmoothingEnabled = true; onto.imageSmoothingQuality = "high";
    onto.globalAlpha = 0.5; onto.drawImage(sheet, c.x - w / 2 + 1.1, c.y - h * 0.86 + 0.8, w, h);
    onto.globalAlpha = 0.84; onto.drawImage(sheet, c.x - w / 2, c.y - h * 0.86, w, h);
    onto.globalAlpha = 1;
    if (night) { const s = 120 * c.k, a = onto.createRadialGradient(c.x, c.y - 34, 0, c.x, c.y - 34, s); a.addColorStop(0, "rgba(240,190,130,.12)"); a.addColorStop(1, "rgba(240,190,130,0)"); onto.fillStyle = a; onto.fillRect(c.x - s, c.y - 34 - s, s * 2, s * 2); }
    // Snow banked up against the walls.
    for (let i = 0; i < 24; i++) lay(c.x + (-76 + r() * 124) * c.k, c.y - 2 + r() * 8, 20 + r() * 26, 0, 6, i % 4 ? p.white : p.shade, 0.7, -4);
  }
}
