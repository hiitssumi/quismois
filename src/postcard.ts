// The picture a link shows in WhatsApp, X and other apps: the tree itself, with a tag tied beside it.
import type { TreeStyle } from "../shared/options.ts";
import { LAND, paintLand, paintMoon, paintSky } from "./painting.ts";
import type { Globe } from "./flat.ts";
import { frame, themeOf } from "./theme.ts";

const W = 1200, H = 630, FACE = 'Fondamento, Almendra, "Mystery Quest", cursive';
const breath = () => new Promise<void>((r) => setTimeout(r, 0));
const load = (src: string) => new Promise<HTMLImageElement | null>((done) => {
  const i = new Image();
  i.onload = () => done(i); i.onerror = () => done(null); i.src = src;
});

/** Splits words over as few lines as fit, at the largest size that works. */
function fit(g: CanvasRenderingContext2D, text: string, width: number, sizes: number[], lines: number) {
  for (const size of sizes) {
    g.font = `italic ${size}px ${FACE}`;
    const out = [""];
    for (const word of text.split(" ")) {
      const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (g.measureText(next).width <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
    }
    if (size === sizes.at(-1) || (out.length <= lines && out.every((l) => g.measureText(l).width <= width))) return { size, out: out.slice(0, lines) };
  }
  return { size: 40, out: [text] };
}

export async function postcard(stage: Globe, style: TreeStyle, title: string, line: string): Promise<Blob | null> {
  const t = themeOf(style.color), c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = W; c.height = H;
  const [tile, santa] = await Promise.all([load(frame(t).slice(5, -2)), load("/santa.webp"), document.fonts.load(`italic 60px Fondamento`)]);
  const at = { x: 862, y: 322 }, ground = 415, lw = 1760;

  // Painted a layer at a time, so the page never stalls.
  await breath();
  g.drawImage(paintSky(t, true), 0, 0, W, W * (860 / 1400));
  await breath();
  g.drawImage(paintMoon(false), 1062, 18, 128, 128);
  g.drawImage(paintLand(t, true), at.x - lw / 2 - 60, ground - (LAND.ground / LAND.w) * lw, lw, (lw * LAND.h) / LAND.w);
  await breath();
  const shade = g.createRadialGradient(at.x, 540, 60, at.x, 540, 270);
  shade.addColorStop(0, "#1c245099"); shade.addColorStop(1, "#1c245000");
  g.save(); g.translate(0, 405); g.scale(1, 0.25); g.fillStyle = shade; g.fillRect(at.x - 300, 200, 600, 700); g.restore();
  await stage.portrait(g, W, H, at.x, at.y);
  if (santa) g.drawImage(santa, 64, 4, 470, (470 * santa.height) / santa.width);

  // The tag.
  const x = 46, y = 232, w = 540, h = 340, b = 27;
  g.save();
  g.translate(x + w / 2, y + h / 2); g.rotate(-0.022); g.translate(-w / 2, -h / 2);
  g.fillStyle = "#1b163066"; g.fillRect(7, 10, w, h);
  g.fillStyle = `oklch(0.965 ${t.c * 0.22} ${t.h})`; g.fillRect(0, 0, w, h);
  if (tile) {
    const nx = Math.round(w / b), ny = Math.round(h / b), cw = w / nx, ch = h / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!i || !j || i === nx - 1 || j === ny - 1) g.drawImage(tile, ((i + j) % 2) * 40, 0, 40, 40, i * cw, j * ch, cw + 0.5, ch + 0.5);
  }
  g.strokeStyle = "#1b1630"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(b, b, w - b * 2, h - b * 2);
  const one = fit(g, title, w - 116, [92, 84, 76, 68, 60], 1), whole = one.out.join(" ") === title && g.measureText(title).width <= w - 116;
  const big = whole ? one : fit(g, title, w - 116, [62, 56, 50, 44, 38], 2), small = fit(g, line, w - 116, [36, 33], 3);
  const lead = big.size * 1.02, gap = whole ? 22 : 14, tall = big.out.length * lead + gap + small.out.length * small.size * 1.22;
  let base = (h - tall) / 2 + big.size * 0.8;
  const write = (text: string, size: number, color: string) => {
    g.font = `italic ${size}px ${FACE}`; g.fillStyle = g.strokeStyle = color; g.lineWidth = size * 0.02; g.lineJoin = "round";
    g.fillText(text, 58, base, w - 116); g.strokeText(text, 58, base, w - 116);
  };
  for (const l of big.out) { write(l, big.size, t.accent); base += lead; }
  base += gap - big.size * 0.8 + small.size * 0.8;
  for (const l of small.out) { write(l, small.size, "#1b1630"); base += small.size * 1.22; }
  g.restore();

  // WhatsApp skips pictures over about 300 KB.
  for (const q of [0.86, 0.76, 0.64, 0.5]) {
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size < 280_000) return blob;
  }
  return null;
}
