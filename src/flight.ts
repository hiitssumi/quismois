// Santa's team. Nothing here moves as one picture: each reindeer leaps in its own time and to its
// own height, while the whole team winds across the sky
// along one flowing, curling line. They always face the way they are going.
import { defs, sled, team } from "./cast.ts";
import { Rope } from "./rope.ts";

/** One bound takes this long, in the sky and in the forest alike. */
export const GAIT = 1.03;
/** The shape of a bound, `u` from 0 (feet together on the ground) to 1. Nose up, over, and nose down. */
export const bound = (u: number) => ({ lift: 4 * u * (1 - u), tilt: -9 * Math.sin(u * Math.PI * 2) });
/** Lines the eight leg drawings up with the bound, so the legs are at full stretch at the top of it. */
export const inStep = (phase: number) => `${((-0.5 - phase) * GAIT).toFixed(3)}s`;

const NS = "http://www.w3.org/2000/svg";
const make = (tag: string, inner = "", cls = "") => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); e.innerHTML = inner; return e; };
const set = (e: Element, x: number, y: number, turn: number, k: number, ox: number, oy: number) => e.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${k.toFixed(3)}) translate(${ox} ${oy})`);
type Spot = { x: number; y: number; tilt: number };

export class Flight {
  readonly svg = make("svg", defs) as SVGSVGElement;
  private deer = team.map((art, i) => { const g = make("g", art, "flyer8"); g.style.setProperty("--shift", inStep(this.phase(i))); return g; });
  private sled = make("g", sled);
  private reins = [0, 1].map(() => { const g = make("g", '<path class="strap"/><path class="jingle"/>'); return g; });
  private ropes = [new Rope(), new Rope()];
  private beat: number[] = [];
  /** Called as each reindeer comes down: which one, how far left or right, and how near. */
  onLand = (_i: number, _pan: number, _near: number) => {};
  private sparkAt = 0;
  /** Called now and then with a point just behind the sleigh, for a sparkle that drifts off and dies. Only while he is flying. */
  onSpark = (_x: number, _y: number) => {};
  private born = performance.now();
  private x = NaN;
  private slack: number[][] = [[], []];
  private rest = 0;
  private last = 0;
  private glee = 0;

  constructor() {
    this.svg.setAttribute("aria-hidden", "true");
    this.svg.dataset.born = String(this.born);
    const row = (far: number) => this.deer.filter((_, i) => i % 2 === far);
    this.svg.append(...row(1), this.reins[1], this.sled, ...row(0), this.reins[0]);
  }

  /** Spread round the bound, so no two are ever at the same point of it. */
  private phase(i: number) { return ((i * 3) % 8) / 8; }

  /** Everyone leaps higher for a moment. */
  cheer() { this.glee = 1; }

  /** Where the top of the globe is. On phones they fly in the gap between it and the moon. */
  dome = 0;
  private low = 0;

  /** The flowing line they follow: long curves with a smaller ripple in them, so no two bends are alike. */
  private spot(x: number): Spot {
    const H = innerHeight, small = innerWidth < 800, rise = small ? 13 : 34, long = small ? 46 : 74;
    const line = (v: number) => (small ? this.low : Math.max(98, H * 0.125)) + rise * Math.sin(v / long) + rise * 0.32 * Math.sin(v / (long * 0.53) + 1.3);
    return { x, y: line(x), tilt: (Math.atan((line(x + 5) - line(x - 5)) / 10) * 180 * 0.8) / Math.PI };
  }

  tick(still = false) {
    const t = (performance.now() - this.born) / 1000, dt = Math.min(0.1, t - this.last), W = innerWidth, small = W < 800;
    this.last = t;
    const line = Math.min(172, Math.max(100, this.dome + 8));
    this.low = this.low && !still ? this.low + (line - this.low) * Math.min(1, dt * 2) : line;
    if (Number.isNaN(this.x)) this.x = still ? W * 0.55 : W * (small ? 0.1 : 0.34);
    if (!still) this.x += dt * (small ? 28 : 52) * (1 + 0.25 * Math.sin(t * 0.5));
    if (this.x > W + 230) { this.rest += dt; if (this.rest < 5) return; this.rest = 0; this.x = small ? -190 : -320; }
    this.glee = Math.max(0, this.glee - dt / 2.4);

    const u = small ? 0.56 : Math.min(1.08, 0.6 + W / 3600), me = this.spot(this.x), sx = me.x, sy = me.y;
    set(this.sled, sx, sy, me.tilt, 0.37 * u, -80, -90);
    /** From a spot on the drawing to a spot in the sky. */
    const pin = (x: number, y: number, turn: number, k: number, px: number, py: number) => { const a = (turn * Math.PI) / 180, lx = px * k, ly = py * k; return [x + Math.cos(a) * lx - Math.sin(a) * ly, y + Math.sin(a) * lx + Math.cos(a) * ly]; };
    const hand = pin(sx, sy, me.tilt, 0.37 * u, 69, -17);

    const necks: number[][][] = [[], []];
    this.deer.forEach((g, i) => {
      const pair = i >> 1, far = i & 1, p = this.spot(sx + (72 + pair * 53 + far * 17) * u + Math.sin(t * (0.7 + pair * 0.11) + i * 2.3) * 4.5 * u);
      const step = still ? { lift: 0.6, tilt: 0 } : bound((t / GAIT + this.phase(i)) % 1);
      const y = p.y - 9 * u - far * 13 * u - step.lift * (20 + ((i * 5) % 8)) * u * (1 + this.glee) + 14 * u;
      const turn = p.tilt + step.tilt, k = (far ? 0.142 : 0.158) * u;
      set(g, p.x, y, turn, k, -112, -58);
      necks[far].push(pin(p.x, y, turn, k, 72, 8));
    });
    // The reins hang from hand to neck to neck. Worked out beside the sleigh, so its own travel does not drag on them.
    necks.forEach((row, far) => {
      const ties = [hand, ...row].map(([x, y]) => [x - sx, y - sy]), slack = this.slack[far];
      // Rope is paid out and taken in slowly round the bends, too slowly to hide a leap.
      for (let k = 0; k < row.length; k++) { const gap = Math.hypot(ties[k + 1][0] - ties[k][0], ties[k + 1][1] - ties[k][1]) * 1.13 + 3 * u; slack[k] = slack[k] ? slack[k] + (gap - slack[k]) * (1 - Math.exp(-dt * 2)) : gap; }
      this.ropes[far].tick(ties, slack, still ? 3 : dt);
      this.ropes[far].draw(sx, sy).forEach((d, k) => this.reins[far].children[k].setAttribute("d", d));
    });
    const seen = Math.min(1, Math.max(0, (sx + 200) / 260), Math.max(0, (W + 60 - sx) / 260));
    if (!still && seen) this.deer.forEach((_, i) => { const n = Math.floor(t / GAIT + this.phase(i)); if (n !== this.beat[i]) { this.beat[i] = n; this.onLand(i, (sx / W) * 2 - 1, seen * 0.85); } });
    if (!still && t > this.sparkAt) { this.sparkAt = t + 0.09 + Math.random() * 0.16; const p = this.spot(sx - (24 + Math.random() * 34) * u); this.onSpark(p.x, p.y + (Math.random() * 30 - 4) * u); }
  }
}
