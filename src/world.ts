// Everything around the globe: painted sky, scenery, and creatures you can poke.
import { bird, burst, cat, corner, deer, fawn, GROUND, landscape, moon, sleigh, star } from "./art.ts";
import { chime } from "./sound.ts";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (cls: string, html = "") => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; return d; };

/** Dry-brush streaks in light and dark, laid over a sky whose colours come from the theme. */
function streaks() {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = 1100; c.height = 700;
  g.lineCap = "round";
  for (let i = 0; i < 1300; i++) {
    const y = Math.random() * c.height, x = Math.random() * c.width - 100, w = 60 + Math.random() * 280;
    g.strokeStyle = Math.random() < 0.55 ? "#fff" : "#0a1030";
    g.globalAlpha = 0.015 + Math.random() * 0.05;
    g.lineWidth = 1 + Math.random() ** 3 * 22;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + w / 2, y + Math.random() * 18 - 9, x + w, y + Math.random() * 14 - 7);
    g.stroke();
  }
  return c;
}

function grain() {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = c.height = 180;
  const d = g.createImageData(180, 180);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 60; d.data[i + 1] = 20; d.data[i + 2] = 50; d.data[i + 3] = Math.random() ** 3 * 70; }
  g.putImageData(d, 0, 0);
  return `url(${c.toDataURL()})`;
}

export function sparkle(x: number, y: number, size = 26, color = "#fff3d6") {
  if (calm.matches) return;
  const s = el("sparkle", `<svg viewBox="-20 -20 40 40"><path d="${burst(0, 0, 18)}" stroke="${color}" stroke-width="3.500" stroke-linecap="round"/></svg>`);
  s.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
  document.body.append(s);
  const dx = Math.random() * 50 - 25, dy = 20 + Math.random() * 50;
  s.animate([{ transform: "translate(-50%,-50%) scale(.2)" }, { transform: "translate(-50%,-50%) scale(1) rotate(30deg)", offset: 0.3 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0) rotate(160deg)` }], { duration: 900, easing: "ease-out" }).onfinish = () => s.remove();
}

const COLORS = ["#ffffff", "#f3d27a", "#dbe6f4", "#e9b949"];
export function sprinkle(x: number, y: number, count = 9, spread = 60) {
  for (let i = 0; i < count; i++) sparkle(x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, 16 + Math.random() * 24, COLORS[i % 4]);
}

type Creature = "deer" | "bird" | "cat" | "star" | "fawn" | "moon" | "sleigh";
const HERD = [["#8a5a3a", true], ["#c99a5e", false], ["#f6efe0", true], ["#a8462f", true], ["#6a4636", true]] as const;

export class World {
  private root = el("world");
  private land = el("land", landscape());
  private herdAt = 0;

  constructor() {
    const day = el("sky"), night = el("sky night");
    let dots = "";
    for (let i = 0; i < 90; i++) dots += i % 6 ? `<circle cx="${Math.random() * 1400}" cy="${Math.random() * 620}" r="${1 + Math.random() * 2.6}" fill="#fff3d6"/>`
      : `<path d="${burst(Math.random() * 1400, Math.random() * 520, 8 + Math.random() * 14)}" stroke="${i % 12 ? "#fff3d6" : "#ffd23f"}" stroke-width="2" stroke-linecap="round"/>`;
    const stars = el("dots", `<svg viewBox="0 0 1400 800" preserveAspectRatio="xMidYMin slice">${dots}</svg>`);
    const brush = el("sky brush");
    brush.append(streaks());
    this.root.append(day, night, brush, stars, this.creature("moon", moon, "moon"));
    [[8, 20], [31, 11], [55, 17], [90, 25], [73, 9]].forEach(([x, y], i) => {
      const s = this.creature("star", star, "starling");
      s.style.cssText = `left:${x}%;top:${y}%;--i:${i}`;
      this.root.append(s);
    });
    this.land.append(this.creature("fawn", fawn, "fawn"));
    this.root.append(this.land,
      this.creature("bird", bird("#b8202e", "#8f1622"), "bird one"), this.creature("bird", bird("#8a5a3a", "#c98a56"), "bird two"), this.creature("cat", cat, "cat"),
      this.creature("sleigh", `${sleigh}<svg class="reins" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34C90 10 130 30 190 20S330 34 400 14" fill="none" stroke="#e9b949" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>${deer("#8a5a3a")}${deer("#a8764a")}`, "sleigh"));
    const snow = el("snowfall");
    if (!calm.matches) for (let i = 0; i < 46; i++) {
      const f = el("fall"), d = 9 + Math.random() * 12;
      f.style.cssText = `left:${Math.random() * 100}%;width:${3 + Math.random() * 6}px;animation-duration:${d}s;animation-delay:${-Math.random() * d}s;--sway:${Math.random() * 120 - 60}px`;
      snow.append(f);
    }
    this.root.append(snow);
    document.body.prepend(this.root);
    for (const c of ["tl", "tr", "bl", "br"]) document.body.append(el(`corner ${c}`, corner));
    const g = el("grain");
    document.documentElement.style.setProperty("--grain", grain());
    document.body.append(g);

    let last = 0;
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.timeStamp - last > 70) { last = e.timeStamp; sparkle(e.clientX, e.clientY, 9 + Math.random() * 15, COLORS[Math.floor(Math.random() * 4)]); } });
    addEventListener("pointermove", (e) => { this.root.style.setProperty("--px", String(e.clientX / innerWidth - 0.5)); });
    if (!calm.matches) {
      setTimeout(() => this.herd(), 2500);
      setInterval(() => { if (!document.hidden) this.herd(); }, 16_000);
    }
  }

  private creature(kind: Creature, art: string, cls: string) {
    const d = el(`critter ${cls}`, `<div class="body">${art}</div>`);
    d.dataset.critter = kind;
    return d;
  }

  setNight(k: number) { document.documentElement.style.setProperty("--night", k.toFixed(3)); }

  /** Slides the scenery so the terrace is under the globe. */
  align(centre: number, ground: number) {
    const w = Math.max(innerWidth * 1.45, 1150);
    this.land.style.width = `${w}px`;
    this.land.style.transform = `translate(${centre - w / 2}px, ${ground - (GROUND / 2000) * w}px)`;
  }

  at(x: number, y: number) {
    for (const e of document.elementsFromPoint(x, y)) { const c = e.closest<HTMLElement>("[data-critter]"); if (c) return c; }
    return null;
  }

  poke(c: HTMLElement, x: number, y: number) {
    const kind = c.dataset.critter as Creature, body = c.querySelector<HTMLElement>(".body")!;
    sprinkle(x, y);
    chime(kind === "cat" ? "meow" : kind === "bird" ? "tweet" : "poke");
    if (kind === "deer" || kind === "fawn") this.herd();
    if (calm.matches) return;
    const moves: Record<Creature, Keyframe[]> = {
      moon: [{ transform: "none" }, { transform: "rotate(25deg) scale(1.15)" }, { transform: "rotate(-20deg) scale(1.1)" }, { transform: "none" }],
      star: [{ transform: "none" }, { transform: "translateY(-40px) rotate(200deg) scale(1.4)" }, { transform: "rotate(360deg)" }],
      bird: [{ transform: "none" }, { transform: "translate(70px,-90px) rotate(-30deg)" }, { transform: "translate(150px,-20px) rotate(170deg)" }, { transform: "translate(60px,50px) rotate(300deg)" }, { transform: "rotate(360deg)" }],
      cat: [{ transform: "none" }, { transform: "translateY(-70px) rotate(-190deg)" }, { transform: "rotate(-360deg)" }],
      fawn: [{ transform: "none" }, { transform: "translateY(-60px) rotate(-8deg)" }, { transform: "none" }, { transform: "translateY(-30px) rotate(6deg)" }, { transform: "none" }],
      deer: [{ transform: "none" }, { transform: "translateY(-90px) rotate(-14deg)" }, { transform: "none" }],
      sleigh: [{ transform: "none" }, { transform: "translateY(-50px) rotate(-10deg)" }, { transform: "translateY(20px) rotate(8deg)" }, { transform: "none" }],
    };
    body.animate(moves[kind], { duration: kind === "bird" ? 1500 : 900, easing: "ease-in-out" });
  }

  /** A few deer bound across the meadow. */
  herd() {
    if (calm.matches || performance.now() - this.herdAt < 4000) return;
    this.herdAt = performance.now();
    const left = Math.random() < 0.5, picks = [...HERD].sort(() => Math.random() - 0.5).slice(0, 3);
    picks.forEach(([color, antlers], i) => {
      const d = this.creature("deer", deer(color, antlers), "deer");
      this.land.append(d);
      const w = this.land.clientWidth, size = d.clientWidth, hops = 7, frames: Keyframe[] = [];
      for (let k = 0; k <= hops * 2; k++) {
        const x = (k / (hops * 2)) * (w + size * 2) - size, up = k % 2;
        frames.push({ transform: `translate(${left ? x : w - x - size}px, ${up ? -size * 0.42 : 0}px) scaleX(${left ? 1 : -1}) rotate(${up ? 0 : k % 4 ? 9 : -9}deg)`, easing: up ? "ease-in" : "ease-out" });
      }
      d.animate(frames, { duration: 7200, delay: i * 420, fill: "both" }).onfinish = () => d.remove();
    });
  }
}
