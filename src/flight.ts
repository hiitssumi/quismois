// Santa's team. Nothing here moves as one picture: each reindeer leaps in its own time and to its
// own height along a level road, and the sleigh glides steadily behind them.
import { defs, sled, team } from "./cast.ts";

/** One bound takes this long, in the sky and in the forest alike. */
export const GAIT = 1.03;
/** The shape of a bound, `u` from 0 (feet together on the ground) to 1. Nose up, over, and nose down. */
export const bound = (u: number) => ({ lift: 4 * u * (1 - u), tilt: -9 * Math.sin(u * Math.PI * 2) });
/** Lines the eight leg drawings up with the bound, so the legs are at full stretch at the top of it. */
export const inStep = (phase: number) => `${((-0.5 - phase) * GAIT).toFixed(3)}s`;

const NS = "http://www.w3.org/2000/svg";
const make = (tag: string, inner = "", cls = "") => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); e.innerHTML = inner; return e; };
const set = (e: Element, x: number, y: number, turn: number, k: number, ox: number, oy: number) => e.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${k.toFixed(3)}) translate(${ox} ${oy})`);

export class Flight {
  readonly svg = make("svg", defs) as SVGSVGElement;
  private deer = team.map((art, i) => { const g = make("g", art, "flyer8"); g.style.setProperty("--shift", inStep(this.phase(i))); return g; });
  private sled = make("g", sled);
  private reins = [0, 1].map(() => { const g = make("g", '<path class="strap"/><path class="jingle"/>'); return g; });
  private sparkAt = 0;
  /** Called now and then with a point just behind the sleigh, for a sparkle that drifts off and dies. */
  onSpark = (_x: number, _y: number) => {};
  private born = performance.now();
  private x = NaN;
  private rest = 0;
  private last = 0;
  private glee = 0;

  constructor() {
    this.svg.setAttribute("aria-hidden", "true");
    const row = (far: number) => this.deer.filter((_, i) => i % 2 === far);
    this.svg.append(...row(1), this.reins[1], this.sled, ...row(0), this.reins[0]);
  }

  /** Spread round the bound, so no two are ever at the same point of it. */
  private phase(i: number) { return ((i * 3) % 8) / 8; }

  /** Everyone leaps higher for a moment. */
  cheer() { this.glee = 1; }

  tick(still = false) {
    const t = (performance.now() - this.born) / 1000, dt = Math.min(0.1, t - this.last), W = innerWidth, H = innerHeight, small = W < 800;
    this.last = t;
    if (Number.isNaN(this.x)) this.x = still ? W * 0.55 : W * (small ? 0.1 : 0.34);
    const long = small ? 190 : 300;
    if (!still) this.x += dt * (small ? 26 : 46) * (1 + 0.25 * Math.sin(t * 0.5));
    if (this.x > W + 230) { this.rest += dt; if (this.rest < 5) return; this.rest = 0; this.x = -long; }
    this.glee = Math.max(0, this.glee - dt / 2.4);

    // The road is dead level and so is the sleigh. All the rise and fall comes from the reindeer.
    const road = H * (small ? 0.115 : 0.1);
    // Further off means smaller, so they shrink a little as they go.
    const size = (x: number) => (small ? 0.56 : Math.min(1.12, 0.62 + W / 3600)) * (1.1 - 0.22 * Math.max(0, Math.min(1, x / W)));
    const u0 = size(this.x), sx = this.x, sy = road + 9 * u0;
    set(this.sled, sx, sy, 0, 0.37 * u0, -80, -90);
    const hand = [sx + 69 * 0.37 * u0, sy - 17 * 0.37 * u0];

    const necks: number[][][] = [[], []];
    this.deer.forEach((g, i) => {
      const pair = i >> 1, far = i & 1, u = size(sx + 70 + pair * 52);
      const x = sx + (72 + pair * 53 + far * 17) * u0 + Math.sin(t * (0.7 + pair * 0.11) + i * 2.3) * 4.5 * u;
      const step = still ? { lift: 0.6, tilt: 0 } : bound((t / GAIT + this.phase(i)) % 1);
      const y = road - far * 13 * u - step.lift * (20 + ((i * 5) % 8)) * u * (1 + this.glee) + 14 * u;
      const turn = step.tilt, k = (far ? 0.142 : 0.158) * u, a = (turn * Math.PI) / 180;
      set(g, x, y, turn, k, -112, -58);
      necks[far].push([x + (Math.cos(a) * 72 - Math.sin(a) * 8) * k, y + (Math.sin(a) * 72 + Math.cos(a) * 8) * k]);
    });
    necks.forEach((row, far) => {
      let at = hand, d = `M${at[0].toFixed(1)} ${at[1].toFixed(1)}`;
      for (const to of row) { d += `Q${((at[0] + to[0]) / 2).toFixed(1)} ${((at[1] + to[1]) / 2 + 5).toFixed(1)} ${to[0].toFixed(1)} ${to[1].toFixed(1)}`; at = to; }
      for (const p of this.reins[far].children) p.setAttribute("d", d);
    });
    if (!still && t > this.sparkAt) { this.sparkAt = t + 0.09 + Math.random() * 0.16; this.onSpark(sx - (26 + Math.random() * 34) * u0, sy + (Math.random() * 34 - 8) * u0); }
  }
}
