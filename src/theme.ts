// The tree's colour sets the colour of the whole world. Gold, snow and holly stay put,
// so every version still looks like Christmas.
import type { TreeStyle } from "../shared/options.ts";

/** hue/chroma of the world, hue/lightness/chroma of the glow on the horizon, button colour, drum band. */
type Theme = { h: number; c: number; glow: string; accent: string; band: string };

export const THEMES: Record<TreeStyle["color"], Theme> = {
  moss: { h: 160, c: 0.062, glow: "85 .8 .1", accent: "#b3202c", band: "#a81c2b" },
  blue: { h: 258, c: 0.105, glow: "60 .82 .075", accent: "#b3202c", band: "#23479c" },
  teal: { h: 200, c: 0.07, glow: "75 .84 .07", accent: "#b3202c", band: "#12666e" },
  lilac: { h: 300, c: 0.09, glow: "20 .8 .08", accent: "#7a2a6b", band: "#5f429c" },
  magenta: { h: 352, c: 0.105, glow: "60 .82 .095", accent: "#1f6b45", band: "#a3174f" },
  tangerine: { h: 32, c: 0.085, glow: "80 .84 .11", accent: "#1f6b45", band: "#b0431c" },
  snow: { h: 245, c: 0.028, glow: "70 .88 .04", accent: "#b3202c", band: "#b3202c" },
};

export function applyTheme(color: TreeStyle["color"]) {
  const t = THEMES[color] ?? THEMES.moss, root = document.documentElement.style, [gh, gl, gc] = t.glow.split(" ");
  root.setProperty("--h", String(t.h));
  root.setProperty("--c", String(t.c));
  root.setProperty("--glow", `oklch(${gl} ${gc} ${gh})`);
  root.setProperty("--accent", t.accent);
}
