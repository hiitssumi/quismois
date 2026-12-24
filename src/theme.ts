// The tree's colour sets the colour of the whole world. Gold, snow and red stay put,
// so every version still looks like Christmas.
import type { TreeStyle } from "../shared/options.ts";
import { scrollwork } from "./scrollwork.ts";

/** h: the land's hue. h2: the hue the top of the sky drifts to. c: how strong the colour is. */
export type Theme = { h: number; h2: number; c: number; accent: string; band: string };

export const THEMES: Record<TreeStyle["color"], Theme> = {
  moss: { h: 172, h2: 250, c: 0.085, accent: "#b3202c", band: "#a81c2b" },
  blue: { h: 262, h2: 284, c: 0.135, accent: "#b3202c", band: "#23479c" },
  teal: { h: 208, h2: 258, c: 0.095, accent: "#b3202c", band: "#12666e" },
  lilac: { h: 298, h2: 268, c: 0.11, accent: "#8a2150", band: "#5f429c" },
  magenta: { h: 350, h2: 292, c: 0.115, accent: "#1f6b45", band: "#a3174f" },
  tangerine: { h: 30, h2: 338, c: 0.09, accent: "#1f6b45", band: "#b0431c" },
  snow: { h: 248, h2: 270, c: 0.045, accent: "#b3202c", band: "#b3202c" },
};
export const themeOf = (color: TreeStyle["color"]) => THEMES[color] ?? THEMES.moss;

/** Checkered border of hand-cut stars, for the tag in link pictures. */
export function frame(t: Theme) {
  const dark = `oklch(0.24 ${t.c * 0.8} ${t.h2})`, light = `oklch(0.6 ${t.c * 1.3} ${t.h})`;
  let out = "";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    if (x % 3 && y % 3) continue;
    const odd = (x + y) & 1, turn = x * 1.3 + y * 0.7;
    let d = "";
    for (let k = 0; k < 16; k++) { const a = turn + (k / 16) * Math.PI * 2, r = k % 2 ? 6 : 14 + ((k * 5 + x * 3 + y) % 4) * 1.3; d += `${k ? "L" : "M"}${(x * 40 + 20 + Math.cos(a) * r).toFixed(1)} ${(y * 40 + 20 + Math.sin(a) * r).toFixed(1)}`; }
    out += `<rect x="${x * 40}" y="${y * 40}" width="40" height="40" fill="${odd ? light : dark}"/><path d="${d}Z" fill="${odd ? dark : light}"/>`;
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">${out}</svg>`)}")`;
}

export function applyTheme(color: TreeStyle["color"]) {
  const t = themeOf(color), root = document.documentElement.style;
  for (const [k, v] of Object.entries({ "--h": t.h, "--h2": t.h2, "--c": t.c, "--accent": t.accent, "--frame": scrollwork(t), "--frame-open": scrollwork(t, true) })) root.setProperty(k, String(v));
}
