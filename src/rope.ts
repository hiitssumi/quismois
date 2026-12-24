type XY = number[];
const BITS = 8, STEP = 1 / 120;

/** A hanging rope tied at several points. It has weight and momentum: when a tie is jerked up, the slack
    follows late, swings, overshoots and settles, instead of moving as one stiff line. */
export class Rope {
  private at: XY[] = [];
  private was: XY[] = [];
  private spare = 0;

  /** `ties` are the points it is held at, `rest` the length of rope between each pair of them. */
  tick(ties: XY[], rest: number[], dt: number) {
    const last = (ties.length - 1) * BITS;
    if (!this.at.length) {
      for (let i = 0; i <= last; i++) { const s = Math.min(ties.length - 2, Math.floor(i / BITS)), u = i / BITS - s; this.at.push([ties[s][0] + (ties[s + 1][0] - ties[s][0]) * u, ties[s][1] + (ties[s + 1][1] - ties[s][1]) * u + Math.sin(u * Math.PI) * 10]); }
      this.was = this.at.map((p) => [...p]);
    }
    const from = ties.map((_, i) => [...this.at[i * BITS]]);
    this.spare += dt;
    const steps = Math.floor(this.spare / STEP);
    this.spare -= steps * STEP;
    for (let n = 1; n <= steps; n++) {
      const u = n / steps;
      this.at.forEach((p, i) => {
        if (i % BITS === 0) { const k = i / BITS; p[0] = from[k][0] + (ties[k][0] - from[k][0]) * u; p[1] = from[k][1] + (ties[k][1] - from[k][1]) * u; return; }
        const w = this.was[i], vx = (p[0] - w[0]) * 0.99, vy = (p[1] - w[1]) * 0.99;
        w[0] = p[0]; w[1] = p[1];
        p[0] += vx; p[1] += vy + 560 * STEP * STEP;
      });
      for (let pass = 0; pass < 14; pass++) for (let i = 0; i < last; i++) {
        const a = this.at[i], b = this.at[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, pull = 1 - rest[Math.floor(i / BITS)] / BITS / d;
        const tiedA = i % BITS === 0, tiedB = (i + 1) % BITS === 0, ka = tiedA ? 0 : tiedB ? 1 : 0.5, kb = tiedB ? 0 : tiedA ? 1 : 0.5;
        a[0] += dx * pull * ka; a[1] += dy * pull * ka; b[0] -= dx * pull * kb; b[1] -= dy * pull * kb;
      }
    }
  }

  /** The rope as a smooth line, and a dot for every light strung along it. */
  draw(x: number, y: number) {
    const f = (v: number) => v.toFixed(1), p = this.at.map(([a, b]) => [a + x, b + y]);
    let line = `M${f(p[0][0])} ${f(p[0][1])}`, lights = "";
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i], end = i % BITS === 0, c = p[i + 1];
      line += end || !c ? `L${f(a)} ${f(b)}` : `Q${f(a)} ${f(b)} ${f((a + c[0]) / 2)} ${f((b + c[1]) / 2)}`;
      if (i % 2 === 0 && !end) lights += `M${f(a)} ${f(b)}h.1`;
    }
    return [line, lights];
  }
}
