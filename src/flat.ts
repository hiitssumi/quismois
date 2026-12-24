// The globe for phones that can't draw in 3D: the same trees, painted beforehand. It answers to everything the 3D one does.
import type { GiftLook, PublicGift, TreeStyle } from "../shared/options.ts";
import { FULL_CIRCLE, GIFT, RINGS } from "../shared/options.ts";
import type { Stage } from "./stage.ts";

/** What the page asks of a globe, whichever kind it is. */
export type Globe = Pick<Stage, "onPick" | "onTree" | "onMiss" | "onSpin" | "onNight" | "onAlign" | "isScenery" | "look" | "focus" | "setPreview" | "setTree" | "setGifts" | "setLight" | "writePlaque" | "deliver" | "putBack" | "open" | "heldPoint" | "shake" | "jiggle"> & {
  portrait(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number): void | Promise<void>;
};

// The paintings are 620 by 630, with the globe's middle at 310, 290.
const W = 620, H = 630;
const loaded = new Map<string, Promise<HTMLImageElement | null>>();
function painting(style: TreeStyle) {
  const src = `/trees/${style.shape}-${style.color}.webp`;
  if (!loaded.has(src)) loaded.set(src, new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { loaded.delete(src); done(null); }; i.src = src; }));
  return loaded.get(src)!;
}

const INK = "#1b1630";
const hex = (list: readonly { id: string; hex?: string }[], id: string) => list.find((o) => o.id === id)?.hex ?? "#f6ecd6";

/** One wrapped box, standing on (x, y). */
function box(g: CanvasRenderingContext2D, look: GiftLook, x: number, y: number, size: number, opened = false) {
  const w = size * (look.shape === "flat" ? 1.25 : look.shape === "tall" ? 0.8 : 1), h = size * (look.shape === "flat" ? 0.6 : look.shape === "tall" ? 1.35 : 0.95);
  const paper = hex(GIFT.paper, look.paper), ribbon = hex(GIFT.ribbon, look.ribbon), left = x - w / 2, top = y - h;
  g.save();
  g.lineWidth = Math.max(1.6, size / 20); g.strokeStyle = INK; g.lineJoin = "round";
  g.beginPath(); g.roundRect(left, top, w, h, look.shape === "round" ? w * 0.3 : size * 0.05);
  g.fillStyle = paper; g.fill();
  g.save(); g.clip();
  g.fillStyle = "#ffffff80";
  const cell = size / 5;
  if (look.pattern === "stripes") for (let i = 0; i < w; i += cell * 1.4) g.fillRect(left + i, top, cell * 0.6, h);
  else if (look.pattern === "tartan" || look.pattern === "gingham") { for (let i = 0; i < w; i += cell * 1.5) g.fillRect(left + i, top, cell * 0.6, h); for (let i = 0; i < h; i += cell * 1.5) g.fillRect(left, top + i, w, cell * 0.6); }
  else if (look.pattern !== "plain" && look.pattern !== "foil") for (let i = 0; i < w / cell; i++) for (let j = 0; j < h / cell; j++) { g.beginPath(); g.arc(left + (i + (j % 2 ? 0.9 : 0.4)) * cell, top + (j + 0.5) * cell, cell * 0.2, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = ribbon;
  g.fillRect(x - size * 0.08, top, size * 0.16, h);
  if (!opened) g.fillRect(left, top + h * 0.42, w, size * 0.13);
  g.beginPath(); g.roundRect(left, top, w, h, look.shape === "round" ? w * 0.3 : size * 0.05); g.stroke();
  if (!opened) for (const side of [-1, 1]) { g.beginPath(); g.ellipse(x + side * size * 0.17, top - size * 0.08, size * 0.18, size * 0.1, side * -0.5, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}

/** Where a gift stands: an arc in front of the tree, then smaller arcs that climb it. */
function spot(index: number) {
  let ring = 0, i = index;
  while (ring < RINGS.length - 1 && i >= RINGS[ring]) i -= RINGS[ring++];
  const n = RINGS[ring], side = i % 2 ? 1 : -1, off = Math.ceil(i / 2) / (n / 2);
  const a = off * side * 1.35;
  return { ring, x: W / 2 + Math.sin(a) * (178 - ring * 17), y: 446 - ring * 27 + Math.cos(a) * (58 - ring * 5) };
}

export class FlatGlobe implements Globe {
  onPick: Globe["onPick"] = () => {};
  onTree: Globe["onTree"] = () => {};
  onMiss: Globe["onMiss"] = () => {};
  onSpin: Globe["onSpin"] = () => {};
  onNight: Globe["onNight"] = () => {};
  onAlign: Globe["onAlign"] = () => {};
  isScenery: Globe["isScenery"] = () => false;
  look = 0;
  private canvas = document.createElement("canvas");
  private style?: TreeStyle;
  private name = "";
  private spot?: Element;
  private gifts: PublicGift[] = [];
  private preview: GiftLook | null = null;
  private art: HTMLImageElement | null = null;

  constructor(private under: HTMLElement) {
    this.canvas.id = "flat";
    this.canvas.width = W; this.canvas.height = H;
    under.after(this.canvas);
    this.canvas.addEventListener("click", (e) => this.onTree(e.clientX, e.clientY));
    // Taps beside the globe belong to the scenery.
    under.addEventListener("click", (e) => this.onMiss(e.clientX, e.clientY));
    new ResizeObserver(() => this.place()).observe(under);
  }

  focus(e: Element) {
    if (e !== this.spot) { this.spot = e; new ResizeObserver(() => this.place()).observe(e); }
    this.place();
  }

  private place() {
    const box = this.spot?.getBoundingClientRect();
    if (!box || box.width < 40 || box.height < 40) return;
    const k = Math.min(box.height / 590, box.width / 480), x = box.left + box.width / 2, top = box.top + box.height / 2 - 322 * k;
    this.canvas.style.cssText = `left:${x - (W / 2) * k}px;top:${top}px;width:${W * k}px;height:${H * k}px`;
    this.under.style.opacity = "0";
    this.onAlign(x, top + 425 * k, top + 290 * k, 235 * k);
  }

  private async draw() {
    const { style, name } = this;
    if (!style) return;
    const art = await painting(style);
    if (style !== this.style || name !== this.name || !art) return;
    this.art = art;
    this.show();
  }

  private show() {
    if (!this.art) return;
    const g = this.canvas.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    this.paint(g, this.art, W / 2, 322);
    const placed = this.gifts.map((gift, i) => ({ gift, ...spot(i) })).sort((a, b) => b.ring - a.ring || a.y - b.y);
    for (const p of placed) box(g, p.gift.look, p.x, p.y, 44 - p.ring * 2, p.gift.opened);
    if (this.preview) box(g, this.preview, W / 2, 522, 96);
  }

  private paint(g: CanvasRenderingContext2D, art: HTMLImageElement, x: number, y: number) {
    g.drawImage(art, x - W / 2, y - 322);
    g.save();
    g.textAlign = "center"; g.fillStyle = "#1b1630"; g.font = 'italic 31px Fondamento, Almendra, cursive';
    g.fillText(this.name, x, y + 247, 162);
    g.restore();
  }

  async portrait(g: CanvasRenderingContext2D, _w: number, _h: number, x: number, y: number) {
    const art = this.style && (await painting(this.style));
    if (!art) throw new Error("The painting didn't load.");
    this.paint(g, art, x, y);
  }

  setTree(style: TreeStyle, name: string) { this.style = { ...style }; this.name = name; void this.draw(); }
  writePlaque(name: string) { this.name = name; void this.draw(); }
  setLight(count: number, full: boolean, _instant?: boolean) { this.onNight(full ? 1 : (Math.min(count, FULL_CIRCLE) / FULL_CIRCLE) * 0.3); return undefined; }
  setPreview(look: GiftLook | null) { this.preview = look && { ...look }; this.show(); }
  setGifts(list: PublicGift[], _animate?: boolean) { this.gifts = list.map((g) => ({ ...g })); this.show(); }
  shake() {}
  jiggle() { this.canvas.animate([{ rotate: "0deg" }, { rotate: "-1.5deg" }, { rotate: "1.2deg" }, { rotate: "0deg" }], { duration: 500, easing: "ease-in-out" }); }
  async deliver(look: GiftLook, _index: number) { this.preview = null; this.gifts.push({ look, opened: false }); this.show(); }
  async putBack() {}
  async open() {}
  heldPoint() { return null as unknown as ReturnType<Stage["heldPoint"]>; }
}
