// Everything around the globe: the painting, the creatures you can poke, and the weather.
import { burst, cat, deer, fawn } from "./art.ts";
import { bells, cross, parsley, thread, wolf } from "./cast.ts";
import { flick } from "./flick.ts";
import { bound, Flight, GAIT, inStep } from "./flight.ts";
import { chimney, HOUSES } from "./village.ts";
import { filmStatic, LAND, metre, air, paintLand, paintMoon, paintSky, weave } from "./painting.ts";
import { chime, footfall, howl, jingle, ring } from "./sound.ts";
import type { Theme } from "./theme.ts";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (cls: string, html = "") => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; return d; };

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

type Creature = "deer" | "cat" | "star" | "fawn" | "moon" | "sleigh" | "wolf" | "bell";
/** Two herds from two old cards: plum, gold and white, then gold, magenta and orange. */
const HERDS = [[["#2a1a3a", true], ["#a8791f", true], ["#fffaf0", true]], [["#d9a21b", false], ["#d11a62", true], ["#ee5a2c", false]]] as const;

/** Snow falling in front of the picture. A gust fills the whole screen for a few seconds. */
class Weather {
  readonly canvas = document.createElement("canvas");
  private g = this.canvas.getContext("2d")!;
  private flakes = Array.from({ length: innerWidth < 700 ? 420 : 900 }, () => ({ x: Math.random(), y: Math.random(), near: 0.25 + Math.random() ** 2 * 0.75, sway: Math.random() * 6.3 }));
  private wind = 0;
  private side = 1;
  private last = performance.now();
  pointer = { x: -999, y: -999 };
  onFrame: (dt: number) => void = () => {};

  constructor() {
    this.canvas.className = "weather";
    const fit = () => { this.canvas.width = innerWidth; this.canvas.height = innerHeight; };
    addEventListener("resize", fit);
    fit();
    if (!calm.matches) requestAnimationFrame((t) => this.frame(t));
  }

  gust() { this.wind = 1; this.side *= -1; }

  private frame(t: number) {
    const dt = Math.min(0.1, (t - this.last) / 1000), { width: w, height: h } = this.canvas, g = this.g;
    this.last = t;
    this.wind = Math.max(0, this.wind - dt * 0.17);
    const force = this.wind ** 1.4, count = Math.round(110 + (this.flakes.length - 110) * Math.min(1, this.wind * 1.6));
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#fffdf6";
    for (let i = 0; i < count; i++) {
      const f = this.flakes[i];
      f.sway += dt * (1.2 + force * 3);
      f.x += ((Math.sin(f.sway) * 14 + this.side * force * 950 * f.near) * dt) / w;
      f.y += ((26 + 60 * f.near + force * (170 + Math.sin(f.sway * 1.7) * 260)) * dt) / h;
      // Flakes swirl out of the way of a finger or mouse.
      const dx = f.x * w - this.pointer.x, dy = f.y * h - this.pointer.y, away = Math.hypot(dx, dy) || 1;
      if (away < 130) { const push = ((130 - away) / 130) * 420 * dt; f.x += ((dx / away) * push - (dy / away) * push * 0.6) / w; f.y += ((dy / away) * push + (dx / away) * push * 0.6) / h; }
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      f.x = (f.x + 1.04) % 1.04;
      g.globalAlpha = 0.5 + f.near * 0.45;
      const r = 0.8 + f.near * (2.4 + force * 2.4);
      g.beginPath();
      g.ellipse(f.x * w, f.y * h, r * (1 + force * 0.9), r, this.side * 0.2, 0, 7);
      g.fill();
    }
    this.onFrame(dt);
    requestAnimationFrame((n) => this.frame(n));
  }
}

/** A wolf, and where it stands in the painting (in the painting's own units). */
type Wolf = { el: HTMLElement; x: number; y: number; length: number; move?: Animation; timers: number[] };

export class World {
  private root = el("world");
  private land = el("land");
  private weather = new Weather();
  private flight = new Flight();
  private herdAt = 0;
  private herds = 0;
  private painted?: Theme;
  private pack: Wolf[] = [];
  private look = { x: 0, y: 0, tx: 0, ty: 0 };
  private clock = 0;
  private spot = { x: 0, y: 0, r: 0, ground: 0 };
  private near?: HTMLElement | null;

  constructor() {
    const arc = el("arc");
    // Small glints strewn about the glass by hand: where round it, how far out, how big.
    for (const [i, [turn, out, k]] of [[8, 46, 0.7], [21, 41, 0.32], [29, 48, 0.42], [47, 44, 0.9], [53, 37, 0.28], [71, 47, 0.36], [98, 45, 0.5], [104, 39, 0.26], [127, 48, 0.8], [139, 42, 0.34], [146, 34, 0.24], [163, 46, 0.48], [176, 40, 0.3], [193, 47, 0.62], [-11, 43, 0.4], [-19, 48, 0.28]].entries()) {
      const s = this.creature("star", cross, "cross"), a = (turn * Math.PI) / 180;
      s.style.cssText = `left:${50 + Math.cos(a) * out}%;top:${50 - Math.sin(a) * out}%;--i:${(i * 7) % 16};--k:${k}`;
      arc.append(s);
    }
    const hung = el("bells");
    hung.append(...bells.map((b) => this.creature("bell", b, "bell")));
    for (const [x, y, length] of [[652, 740, 2.1], [1296, 752, 1.75]]) { const f: Wolf = { el: this.creature("wolf", wolf, "wolf"), x, y, length, timers: [] }; this.pack.push(f); this.stand(f, x > LAND.w / 2 ? -1 : 1); }
    this.land.append(this.creature("fawn", fawn, "fawn"), ...this.pack.map((f) => f.el));
    this.land.querySelector<HTMLElement>(".fawn")!.style.setProperty("--air", air(719).toFixed(3));
    const moon = this.creature("moon", "", "moon");
    moon.firstElementChild!.append(paintMoon(false), paintMoon(true));
    const santa = this.creature("sleigh", "", "sleigh");
    santa.firstElementChild!.append(this.flight.svg);
    this.root.append(moon, arc,
      santa,
      this.land, this.creature("cat", cat, "cat"), hung);
    document.body.prepend(this.root);
    document.getElementById("stage")!.after(this.weather.canvas, el("corner tl", thread), el("corner tr", thread), el("corner bl", parsley), el("corner br", parsley));
    const css = document.documentElement.style;
    css.setProperty("--grain", grain());
    css.setProperty("--weave", weave());
    css.setProperty("--veil", weave(true));
    css.setProperty("--static", filmStatic());
    document.body.append(el("weave"), el("static"));

    let last = 0;
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.timeStamp - last > 70) { last = e.timeStamp; sparkle(e.clientX, e.clientY, 9 + Math.random() * 15, COLORS[Math.floor(Math.random() * 4)]); } });
    const follow = (e: PointerEvent) => { this.weather.pointer = { x: e.clientX, y: e.clientY }; this.look.tx = e.clientX / innerWidth - 0.5; this.look.ty = e.clientY / innerHeight - 0.5; };
    addEventListener("pointermove", follow);
    addEventListener("pointerdown", follow);
    addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") { this.weather.pointer = { x: -999, y: -999 }; this.look.tx = this.look.ty = 0; } });
    this.weather.onFrame = (dt) => { this.drift(dt); this.flight.tick(); flick(); };
    this.flight.onLand = (i, pan, near) => jingle(i, pan, near);
    // The same sparkles that follow the mouse, left behind in the air. None over the panel.
    this.flight.onSpark = (x, y) => { if (x > 0 && x < innerWidth && !document.elementsFromPoint(x, y).some((e) => e.id === "panel" || e.closest("dialog, .leap"))) sparkle(x, y, 8 + Math.random() * 13, COLORS[Math.floor(Math.random() * 4)]); };
    if (calm.matches) this.flight.tick(true);
    if (!calm.matches) {
      const often = (first: number, every: number, what: () => void) => { setTimeout(what, first); setInterval(() => { if (!document.hidden) what(); }, every); };
      often(2500, 14_000, () => this.herd());
      often(4500, 9_000, () => this.shoot(innerWidth * (0.3 + Math.random() * 0.6), innerHeight * (0.05 + Math.random() * 0.16)));
      often(7000, 8_500, () => this.wander());
      often(5000, 19_000, () => { const f = this.pack[0]; if (!f.move) this.howl(f.el); });
    }
  }

  /** How far the view has shifted sideways, for the globe to lean with. */
  get lean() { return this.look.x; }

  /** Near things slide further than far things as the pointer moves, and the view never quite sits still. */
  private drift(dt: number) {
    const l = this.look, k = 1 - Math.exp(-dt * 3);
    this.clock += dt;
    l.x += (l.tx + Math.sin(this.clock * 0.23) * 0.14 - l.x) * k;
    l.y += (l.ty + Math.sin(this.clock * 0.31) * 0.1 - l.y) * k;
    const shift = (e: Element, d: number) => { (e as HTMLElement).style.translate = `${(-l.x * d).toFixed(1)}px ${(-l.y * d * 0.5).toFixed(1)}px`; };
    this.root.querySelectorAll(".sky > canvas").forEach((e) => shift(e, 14));
    this.root.querySelectorAll(".moon").forEach((e) => shift(e, 34));
    this.root.querySelectorAll(".land").forEach((e) => shift(e, 26));
  }

  private stand(f: Wolf, face: number) {
    const size = f.length * metre(f.y);
    f.el.style.width = `${size / 20}%`;
    f.el.style.left = `${((f.x - size / 2) / LAND.w) * 100}%`;
    f.el.style.top = `${((f.y - size * 0.7) / LAND.h) * 100}%`;
    f.el.style.transform = `scaleX(${face})`;
    f.el.style.setProperty("--air", air(f.y).toFixed(3));
  }

  /** Sends a wolf bounding to a place in the painting. */
  private run(f: Wolf, x: number, y: number, delay = 0) {
    if (calm.matches) { this.stand(Object.assign(f, { x, y }), 1); return; }
    const box = f.el.getBoundingClientRect(), land = this.land.getBoundingClientRect(), k = LAND.w / land.width;
    f.timers.forEach(clearTimeout);
    if (f.move) { f.x = (box.left + box.width / 2 - land.left) * k; f.y = (box.bottom - land.top) * k; f.move.cancel(); }
    // It grows as it comes nearer and shrinks as it runs off.
    const size = f.length * metre(y), was = (f.length * metre(f.y)) / size;
    const dx = x - f.x, dy = y - f.y, far = Math.hypot(dx, dy), hops = Math.max(1, Math.round(far / (size * 0.95))), time = hops * (250 + size), face = dx < 0 ? -1 : 1;
    if (far < 12) return;
    Object.assign(f, { x, y });
    this.stand(f, face);
    f.el.classList.add("running");
    const frames: Keyframe[] = [];
    for (let i = 0; i <= hops * 2; i++) { const u = 1 - i / (hops * 2), up = i % 2; frames.push({ transform: `translate(${(-dx * u) / k}px, ${(-dy * u - (up ? size * 0.3 : 0)) / k}px) scaleX(${face}) scale(${1 + (was - 1) * u}) rotate(${up ? 0 : i % 4 ? 7 : -7}deg)`, easing: up ? "ease-in" : "ease-out" }); }
    f.move = f.el.animate(frames, { duration: time, delay, fill: "backwards" });
    f.move.onfinish = () => { f.el.classList.remove("running"); f.move = undefined; };
    f.timers = Array.from({ length: hops }, (_, i) => window.setTimeout(() => this.tread("wolf", f.el.getBoundingClientRect()), delay + (time * (i + 1)) / hops));
  }

  private wander() {
    if (this.pack.some((f) => f.move)) return;
    const land = this.land.getBoundingClientRect(), k = LAND.w / land.width, side = Math.random() < 0.5 ? -1 : 1;
    const panel = document.getElementById("panel")!.getBoundingClientRect(), left = panel.right < innerWidth * 0.6 ? panel.right : 0;
    const a = side < 0 ? left + 40 : this.spot.x + this.spot.r * 1.12, b = side < 0 ? this.spot.x - this.spot.r * 1.12 : innerWidth - 50;
    const x = a < b ? a + Math.random() * (b - a) : (a + b) / 2, y = 668 + Math.random() * 90;
    this.call((x - land.left) * k, y);
  }

  private call(x: number, y: number) { this.pack.forEach((f, i) => this.run(f, x + (i ? (Math.random() < 0.5 ? -130 : 130) : 0), y + i * 14, i * 220)); }

  /** A shooting star. */
  private shoot(x: number, y: number) {
    const s = el("shooting"), way = x > innerWidth * 0.55 ? -1 : 1, far = 240 + Math.random() * 200;
    s.style.cssText = `left:${x}px;top:${y}px`;
    this.root.insertBefore(s, this.root.querySelector(".moon"));
    const at = (u: number, k: number) => `translate(${way * far * u}px, ${far * 0.42 * u}px) rotate(${way > 0 ? 23 : 157}deg) scaleX(${k})`;
    s.animate([{ transform: at(0, 0.1), opacity: 0 }, { transform: at(0.35, 1), opacity: 1 }, { transform: at(1, 0.3), opacity: 0 }], { duration: 1100, easing: "ease-out" }).onfinish = () => s.remove();
  }

  /** Something small drifting off: snow shaken from a tree, or a heart of chimney smoke. */
  private puff(x: number, y: number, kind: "snow" | "heart", count: number) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const p = el(`puff ${kind}`), size = kind === "heart" ? 14 + i * 3 : 5 + Math.random() * 9, dx = (Math.random() - 0.5) * 70, dy = kind === "heart" ? -70 - i * 22 : 40 + Math.random() * 70;
      p.style.cssText = `left:${x + (kind === "snow" ? dx * 0.7 : 0)}px;top:${y}px;width:${size}px;height:${size}px`;
      document.body.append(p);
      p.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 0 }], { duration: kind === "heart" ? 2200 : 1100, delay: kind === "heart" ? i * 260 : 0, easing: "ease-out", fill: "backwards" }).onfinish = () => p.remove();
    }
  }

  /** A tap on the painting itself: the sky, the village or the snow each answer in their own way. */
  touch(x: number, y: number) {
    const land = this.land.getBoundingClientRect(), k = LAND.w / land.width, lx = (x - land.left) * k, ly = (y - land.top) * k;
    sprinkle(x, y, 5, 34);
    chime("poke");
    if (ly > LAND.ground - 40) return this.call(lx, Math.max(ly, 664));
    const house = HOUSES.find((h) => Math.abs(lx - h.x) < 85 * h.k && ly > h.y - 145 * h.k && ly < h.y + 14);
    if (house) { const top = chimney(house); return this.puff(land.left + top.x / k, land.top + top.y / k, "heart", 5); }
    if (ly > 230) return this.puff(x, y, "snow", 22);
    if (!calm.matches) for (let i = 0; i < 3; i++) setTimeout(() => this.shoot(x + (Math.random() - 0.5) * 160 * i, y + (Math.random() - 0.5) * 80 * i), i * 180);
  }

  /** Whatever is under the pointer perks up. */
  hover(x: number, y: number) {
    const c = this.at(x, y);
    if (c !== this.near) { this.near?.classList.remove("near"); c?.classList.add("near"); this.near = c; }
    return Boolean(c);
  }

  private creature(kind: Creature, art: string, cls: string) {
    const d = el(`critter ${cls}`, `<div class="body">${art}</div>`);
    d.dataset.critter = kind;
    return d;
  }

  /** Repaints the scene in a new colour and fades it over the old one. */
  paint(theme: Theme) {
    if (theme === this.painted) return;
    this.painted = theme;
    const layer = (night: boolean) => {
      const v = el(night ? "view night" : "view"), sky = el("sky"), land = el("land");
      sky.append(paintSky(theme, night));
      land.append(paintLand(theme, night));
      v.append(sky, land);
      return v;
    };
    const scene = el("scene"), old = [...this.root.querySelectorAll<HTMLElement>(".scene")];
    scene.append(layer(false));
    if (old.length) old.at(-1)!.after(scene); else this.root.prepend(scene);
    // The night version follows a moment later, so changing colour never stalls.
    setTimeout(() => {
      if (this.painted !== theme) return void scene.remove();
      scene.append(layer(true));
      scene.classList.add("on");
      setTimeout(() => old.forEach((o) => o.remove()), 800);
    }, 30);
  }

  setNight(k: number) { document.documentElement.style.setProperty("--night", k.toFixed(3)); }

  gust() { this.weather.gust(); }

  /** Slides the scenery so the terrace is under the globe, and hangs the arc of stars inside it. */
  align(centre: number, ground: number, middle: number, radius: number) {
    // Always deep enough for the snow to reach the bottom of the screen.
    const w = Math.max(innerWidth * 1.45, 1150, ((innerHeight - ground + 16) * LAND.w) / (LAND.h - LAND.ground)), css = document.documentElement.style;
    this.spot = { x: centre, y: middle, r: radius, ground };
    this.flight.dome = middle - radius;
    const next = [w, centre - w / 2, ground - (LAND.ground / LAND.w) * w, centre, middle, radius].map((v) => `${v.toFixed(1)}px`);
    ["--lw", "--lx", "--ly", "--gx", "--gy", "--gr"].forEach((k, i) => { if (css.getPropertyValue(k) !== next[i]) css.setProperty(k, next[i]); });
  }

  at(x: number, y: number) {
    for (const e of document.elementsFromPoint(x, y)) { const c = e.closest<HTMLElement>("[data-critter]"); if (c) return c; }
    return null;
  }

  poke(c: HTMLElement, x: number, y: number) {
    const kind = c.dataset.critter as Creature, body = c.querySelector<HTMLElement>(".body")!;
    sprinkle(x, y);
    const pan = ((c.getBoundingClientRect().left + 40) / innerWidth) * 2 - 1;
    if (kind === "wolf") howl(pan);
    else if (kind === "bell") ring([...c.parentElement!.children].indexOf(c), pan);
    else chime(kind === "cat" ? "meow" : "poke");
    if (kind === "deer" || kind === "fawn") this.herd();
    if (kind === "wolf") this.howl(c);
    if (kind === "sleigh") this.flight.cheer();
    if (kind === "moon") { c.classList.add("awake"); setTimeout(() => c.classList.remove("awake"), 2600); }
    if (calm.matches) return;
    const to = (...list: string[]): Keyframe[] => ["none", ...list, "none"].map((transform) => ({ transform }));
    const moves: Record<Creature, Keyframe[]> = {
      moon: to("rotate(10deg) scale(1.08)", "rotate(-7deg) scale(1.05)"),
      star: to("scale(1.9) rotate(45deg)", "scale(.6) rotate(90deg)", "scale(1.4)"),
      cat: [{ transform: "none" }, { transform: "translateY(-70px) rotate(-190deg)" }, { transform: "rotate(-360deg)" }],
      fawn: to("translateY(-40px) rotate(-8deg)", "none", "translateY(-22px) rotate(6deg)"),
      deer: to("translateY(-90px) rotate(-14deg)"),
      sleigh: to(),
      wolf: to("scale(1.02,.97)", "scale(.98,1.03)"),
      bell: to("rotate(24deg)", "rotate(-20deg)", "rotate(14deg)", "rotate(-9deg)", "rotate(4deg)"),
    };
    body.animate(moves[kind], { duration: kind === "bell" ? 1500 : 900, easing: "ease-in-out" });
  }

  /** A wolf throws its head back, the rest of the pack joins in, and the moon opens its eyes. */
  private howl(first: HTMLElement) {
    this.pack.forEach((f) => setTimeout(() => { f.el.classList.add("howl"); setTimeout(() => f.el.classList.remove("howl"), 2300); }, f.el === first ? 0 : 450));
    const moon = this.root.querySelector(".moon")!;
    setTimeout(() => { moon.classList.add("awake"); setTimeout(() => moon.classList.remove("awake"), 2600); }, 700);
  }

  /** A footstep, heard from where it lands. Quieter further back, silent once out of sight. */
  private tread(kind: "deer" | "wolf", b: DOMRect) {
    const x = b.left + b.width / 2;
    if (x > 0 && x < innerWidth) footfall(kind, (x / innerWidth) * 2 - 1, Math.min(1, 0.35 + b.height / 160));
  }

  /** A few deer bound across the meadow. */
  herd() {
    if (calm.matches || performance.now() - this.herdAt < 4000) return;
    this.herdAt = performance.now();
    const left = Math.random() < 0.5, kind = this.herds++ % 2, picks = HERDS[kind];
    picks.forEach(([color, antlers], i) => {
      const d = this.creature("deer", deer(color, antlers), "deer");
      d.style.setProperty("--air", air(630).toFixed(3));
      this.land.append(d);
      const w = this.land.clientWidth, size = d.clientWidth, hops = 10, wait = i * 420, time = hops * GAIT * 1000, frames: Keyframe[] = [];
      for (let k = 0; k <= hops * 10; k++) {
        const x = (k / (hops * 10)) * (w + size * 2) - size, { lift, tilt } = bound((k % 10) / 10);
        frames.push({ transform: `translate(${left ? x : w - x - size}px, ${-lift * size * 0.42}px) scaleX(${left ? 1 : -1}) rotate(${tilt}deg)` });
      }
      d.style.setProperty("--shift", inStep(-wait / 1000 / GAIT));
      for (let k = 1; k < hops; k++) setTimeout(() => { const b = d.getBoundingClientRect(); if (!d.isConnected) return; this.tread("deer", b); this.puff(b.left + b.width / 2, b.bottom, "snow", 8); sprinkle(left ? b.left : b.right, b.top + b.height * 0.55, 6, 46); }, wait + (k / hops) * time);
      d.animate(frames, { duration: time, delay: wait, fill: "both" }).onfinish = () => d.remove();
    });
  }
}
