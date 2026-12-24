// The three houses across the pond: a manor with an onion-domed tower, a black chapel and a cut-paper cottage, all iced over.
type G = CanvasRenderingContext2D;
type Dry = (x: number, y: number, len: number, angle: number, w: number, color: string, alpha?: number, bend?: number) => void;
type Snow = { white: string; snow: string; shade: string; dark: string; warm: string };

/** Where each house stands, how big it is painted, and where its chimney or steeple ends. */
export const HOUSES = [
  { kind: "chapel", x: 655, y: 508, k: 0.98, top: [-28, -210] },
  { kind: "manor", x: 1338, y: 512, k: 1.04, top: [62, -186] },
  { kind: "cottage", x: 915, y: 496, k: 0.8, top: [36, -140] },
] as const;

export function village(g: G, r: () => number, p: Snow, dry: Dry, night: boolean) {
  const tone = (l: number, c: number, h: number) => `oklch(${(night ? l * 0.8 : l).toFixed(3)} ${c} ${h})`;
  const roof = tone(0.25, 0.03, 300), iron = p.dark, ice = tone(0.93, 0.03, 220), gold = "#ffcf6b", red = "#e2402c";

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
  /** A finial: a pole with beads, a cross-piece and a dab of snow. */
  const finial = (x: number, y: number, h: number, cross = false) => {
    line(`M${x} ${y}V${y - h}`, 1.7);
    g.fillStyle = iron;
    for (const [u, s] of [[0.12, 2.8], [0.4, 2]]) { g.beginPath(); g.ellipse(x, y - h * u, s, s * 0.8, 0, 0, 7); g.fill(); }
    if (cross) line(`M${x - h * 0.2} ${y - h * 0.7}H${x + h * 0.2}`, 1.7);
    else line(`M${x - 4} ${y - h * 0.62}Q${x} ${y - h * 0.5} ${x + 4} ${y - h * 0.62}`, 1.3);
    g.fillStyle = p.white; g.beginPath(); g.arc(x, y - h * 0.12 - 2.4, 1.7, 0, 7); g.fill();
  };
  /** Wrought iron along the top of a roof. */
  const cresting = (x0: number, x1: number, y: number) => {
    line(`M${x0} ${y}H${x1}M${x0} ${y - 3}H${x1}`, 1.1);
    for (let x = x0; x <= x1; x += 4.4) { line(`M${x} ${y}v-6.5`, 1.1); g.fillStyle = r() < 0.55 ? p.white : iron; g.beginPath(); g.arc(x, y - 7, 1.25, 0, 7); g.fill(); }
  };
  /** A lit window with curtains, bars and snow on its sill. */
  const pane = (x: number, y: number, w: number, h: number, glass: string, shape: "arch" | "point" | "round" = "arch") => {
    const m = x + w / 2, d = shape === "round" ? `M${x} ${y + w / 2}a${w / 2} ${w / 2} 0 1 0 ${w} 0a${w / 2} ${w / 2} 0 1 0 ${-w} 0Z`
      : shape === "point" ? `M${x} ${y + h}V${y + h * 0.42}Q${x} ${y + h * 0.16} ${m} ${y}Q${x + w} ${y + h * 0.16} ${x + w} ${y + h * 0.42}V${y + h}Z`
      : `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`;
    if (night) { const s = Math.max(w, h) * 1.7, k = g.createRadialGradient(m, y + h / 2, 0, m, y + h / 2, s); k.addColorStop(0, glass === red ? "rgba(255,90,50,.2)" : "rgba(255,205,110,.24)"); k.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = k; g.fillRect(m - s, y + h / 2 - s, s * 2, s * 2); }
    const path = new Path2D(d);
    g.save(); g.fillStyle = glass; g.fill(path); g.clip(path);
    if (shape === "arch" && w > 7) { g.fillStyle = glass === red ? gold : "#fff1bd"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m, y); g.quadraticCurveTo(m + s * w * 0.1, y + h * 0.7, m + s * w * 0.42, y + h); g.lineTo(m, y + h); g.fill(); } }
    if (shape === "point") for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#a81f24" : "#ff7a45"; g.globalAlpha = 0.5; g.fillRect(x + r() * w, y + r() * h, 3, 4); }
    g.restore();
    line(d, 1.9);
    line(shape === "round" ? `M${m} ${y}V${y + w}M${x} ${y + w / 2}H${x + w}` : `M${m} ${y + 1}V${y + h}M${x} ${y + h * 0.55}H${x + w}`, 1.1);
    if (shape !== "round") { g.fillStyle = p.white; g.beginPath(); g.ellipse(m, y + h + 0.6, w * 0.72, 2.3, 0, 0, 7); g.fill(); }
  };
  const steps = (x: number, w: number) => { for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? p.shade : p.white; g.fillRect(x - w / 2 - i * 3, -6 + i * 3, w + i * 6, 3.4); } };

  const manor = () => {
    const coral = tone(0.57, 0.17, 30), amber = tone(0.72, 0.14, 74), rose = tone(0.78, 0.09, 12), cream = tone(0.9, 0.05, 85);
    // The tower stands behind everything, a little out of true.
    g.save(); g.translate(-36, -80); g.rotate(-0.035); g.translate(36, 80);
    fill("M-54 -70V-186H-18V-70Z", amber, [coral, cream], 9);
    fill("M-54 -134H-18V-126H-54Z", coral); fill("M-54 -186H-18V-179H-54Z", coral);
    pane(-49, -172, 11, 30, red); pane(-34, -172, 11, 30, gold);
    fill("M-57 -184C-76 -203 -58 -219 -44 -225C-39 -228 -37 -235 -36 -246C-35 -235 -33 -228 -28 -225C-14 -219 4 -203 -15 -184Z", roof, [tone(0.34, 0.04, 290)], 8);
    drift([[-63, -206], [-55, -217], [-44, -224], [-36, -227], [-28, -224], [-17, -217]], 8);
    cresting(-60, -12, -184); icicles(-61, -184, -11, -184, 12); finial(-36, -244, 32);
    g.restore();
    // Chimney of red brick.
    fill("M56 -96L58 -168H70L71 -96Z", coral, [red, roof], 5, 0); fill("M54 -166H74V-173H54Z", rose); line("M60 -142H68M64 -148V-136", 2.4); drift([[53, -174], [75, -174]], 7);
    // Wings under steep mansard roofs.
    fill("M-90 0V-90H-36V0Z", coral, [tone(0.48, 0.16, 25), amber], 8); fill("M32 0V-84H88V0Z", coral, [tone(0.48, 0.16, 25), rose], 8);
    fill("M-90 -46H-36V-41H-90ZM32 -46H88V-41H32Z", cream);
    fill("M-102 -86Q-86 -96 -82 -130H-38L-26 -86Z", roof, [tone(0.34, 0.04, 290)], 8); fill("M22 -80L36 -122H76Q80 -90 98 -80Z", roof, [tone(0.34, 0.04, 290)], 8);
    drift([[-94, -96], [-85, -112], [-82, -129], [-60, -131], [-38, -129]], 15); drift([[36, -121], [56, -123], [76, -121], [81, -104], [91, -88]], 15);
    cresting(-80, -42, -132); cresting(40, 74, -124); icicles(-101, -86, -40, -86, 13); icicles(46, -80, 97, -80, 13);
    pane(-84, -80, 11, 27, gold); pane(-68, -80, 11, 27, red); pane(72, -76, 11, 26, gold);
    // The tall middle gable, sweeping up to a point.
    fill("M-32 0V-98L2 -172L36 -98V0Z", rose, [cream, tone(0.7, 0.13, 10)], 12);
    fill("M-20 -92H24V-86H-20Z", amber); pane(-5, -146, 14, 44, red); pane(-20, -112, 10, 22, gold); pane(14, -112, 10, 22, gold);
    fill("M2 -212C-6 -160 -24 -118 -50 -92L-38 -84C-18 -106 -4 -138 2 -172C8 -138 22 -106 42 -84L54 -92C28 -118 10 -160 2 -212Z", roof);
    drift([[-47, -93], [-28, -115], [-12, -148], [-2, -184], [2, -210], [6, -184], [16, -148], [32, -115], [51, -93]], 9);
    icicles(-48, -88, -30, -102, 11); icicles(34, -102, 52, -88, 11); finial(2, -211, 24);
    // Two little pepper-pot turrets and a porch between them.
    for (const [x, wall] of [[-52, amber], [56, amber]] as const) {
      fill(`M${x - 17} 0V-54H${x + 17}V0Z`, wall, [cream, coral], 6);
      pane(x - 12, -44, 10, 30, red); pane(x + 2, -44, 10, 30, red);
      fill(`M${x - 26} -52Q${x - 5} -66 ${x} -96Q${x + 5} -66 ${x + 26} -52Z`, roof);
      drift([[x - 21, -57], [x - 8, -69], [x, -94], [x + 8, -69], [x + 21, -57]], 9); icicles(x - 25, -52, x + 25, -52, 10); finial(x, -95, 17);
    }
    fill("M-30 -52H34V-45H-30Z", roof); drift([[-32, -53], [36, -53]], 8); icicles(-31, -45, 35, -45, 9);
    fill("M-9 0V-24a11 11 0 0 1 22 0V0Z", tone(0.4, 0.09, 40), [roof], 3); pane(-3, -32, 10, 10, gold, "round");
    line("M-28 -45V0M32 -45V0", 2); steps(2, 26);
  };

  const chapel = () => {
    const stone = tone(0.29, 0.025, 290), lit = tone(0.42, 0.03, 280);
    // Nave.
    fill("M-6 0V-68H88V0Z", stone, [lit, p.dark], 8, 0);
    fill("M-12 -64L8 -120H80L98 -64Z", lit, [p.dark], 8); drift([[4, -112], [8, -120], [44, -122], [80, -119], [90, -92]], 38);
    for (let i = 0; i < 26; i++) dry(4 + r() * 78, -112 + r() * 40, 12 + r() * 16, 0.1, 6, i % 3 ? p.white : p.snow, 0.85);
    icicles(-6, -64, 97, -64, 13); pane(18, -50, 12, 32, red, "point"); pane(40, -50, 12, 32, red, "point"); pane(62, -50, 12, 32, red, "point");
    fill("M88 0L94 -30V0Z", stone); finial(80, -120, 18, true);
    // Bell tower with a snowy spire, leaning like everything else here.
    g.save(); g.translate(-28, -90); g.rotate(0.03); g.translate(28, 90);
    fill("M-46 -90V-162H-10V-90Z", stone, [lit, p.dark], 6, 0); pane(-41, -152, 11, 28, gold, "point"); pane(-26, -152, 11, 28, gold, "point");
    fill("M-54 -160L-28 -238L-2 -160Z", p.dark, [stone, lit], 6, 1.2);
    drift([[-28, -236], [-21, -214], [-14, -192], [-5, -165]], 13); drift([[-52, -163], [-40, -166], [-28, -163]], 7);
    icicles(-53, -160, -3, -160, 14); finial(-28, -236, 26, true);
    g.restore();
    // Front gable and its great window.
    fill("M-70 0V-74L-28 -134L14 -74V0Z", stone, [lit, p.dark], 10, 0);
    fill("M-28 -146L-84 -70L-74 -64L-28 -128L18 -64L28 -70Z", p.dark); drift([[-80, -73], [-54, -108], [-28, -144], [-2, -108], [24, -73]], 11);
    icicles(-82, -68, -68, -78, 12); icicles(12, -78, 26, -68, 12); finial(-28, -144, 17, true);
    line("M-46 -20V-62Q-44 -88 -28 -104Q-12 -88 -10 -62V-20Z", 5, lit); pane(-43, -98, 30, 74, red, "point"); line("M-28 -62L-42 -78M-28 -62L-14 -78", 1.4);
    // Stones that caught the snow.
    for (let i = 0; i < 20; i++) dry(-66 + r() * 144, -8 - r() * 52, 4 + r() * 7, 0, 3, i % 3 ? p.shade : p.white, 0.7);
  };

  const cottage = () => {
    const coral = tone(0.6, 0.19, 24), peach = tone(0.8, 0.09, 45), tile = tone(0.34, 0.06, 25);
    fill("M30 -86V-134H48V-86Z", coral, [red, tile], 5); fill("M25 -132H53V-140H25Z", coral); drift([[24, -141], [54, -141]], 9);
    fill("M-2 0V-52H74V0Z", coral, [tone(0.52, 0.18, 22)], 8);
    const tiles = "M-22 -116H56L86 -46H4Z";
    fill(tiles, tile, [tone(0.42, 0.07, 30)], 8);
    g.save(); g.clip(new Path2D(tiles)); g.strokeStyle = p.dark; g.lineWidth = 1.8;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-24 + i * 9 + (j % 2) * 4.5, -110 + j * 11, 5, 0.1, 3.05); g.stroke(); }
    g.restore();
    fill("M-58 0V-50L-26 -112L6 -50V0Z", peach, [coral, tone(0.86, 0.06, 60)], 7);
    fill("M-26 -124L-68 -46L-58 -42L-26 -104L6 -42L16 -46Z", coral);
    drift([[-26, -120], [14, -118], [57, -117], [68, -92]], 22); drift([[-64, -50], [-45, -86], [-26, -121], [-7, -86], [12, -50]], 9);
    icicles(18, -46, 85, -46, 13); icicles(-67, -45, -56, -52, 10);
    pane(-35, -86, 18, 18, gold, "round"); pane(-36, -48, 20, 32, gold); pane(54, -38, 13, 24, gold); pane(12, -38, 11, 24, gold);
    fill("M28 0V-26a10 10 0 0 1 20 0V0Z", tile); pane(33, -28, 10, 10, gold, "round"); steps(38, 20);
  };

  return () => {
    for (const { kind, x, y, k } of HOUSES) {
      g.save(); g.translate(x, y); g.scale(k, k);
      // Windows throw their colour across the snow.
      for (let i = 0; i < 30; i++) dry(-96 + r() * 170, 5 + r() * 30, 14 + r() * 34, 0.12, 4, i % 3 ? p.warm : kind === "chapel" ? "#e8694a" : "#f0a04b", night ? 0.55 : 0.24, 2);
      if (night) { const s = 210, a = g.createRadialGradient(0, -50, 0, 0, -50, s); a.addColorStop(0, "rgba(255,190,110,.24)"); a.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = a; g.fillRect(-s, -50 - s, s * 2, s * 2); }
      ({ manor, chapel, cottage })[kind]();
      // Snow banked up against the walls.
      for (let i = 0; i < 26; i++) dry(-104 + r() * 170, -1 + r() * 8, 24 + r() * 34, 0, 6, i % 4 ? p.white : p.shade, 0.8, -4);
      g.restore();
    }
  };
}
