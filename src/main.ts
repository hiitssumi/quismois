import "@fontsource/fondamento/latin-400-italic.css";
import "@fontsource/kavivanar/latin-400.css";
import "@fontsource/chelsea-market/latin-400.css";
import "@fontsource/mystery-quest/latin-400.css";
import "@fontsource/almendra/latin-700-italic.css";
import "./style.css";
import {
  FULL_CIRCLE, GIFT, hexOf, LETTER, MAX_FROM, MAX_GIFTS, MAX_MESSAGE, MAX_NAME, TREE,
  type GiftLook, type Letter, type Option, type TreeStyle, type TreeView,
} from "../shared/options.ts";
import { paintPaper } from "./build.ts";
import { leapCard, letterPage, restyle } from "./card.ts";
import { designOf } from "./paper.ts";
import { applyTheme, themeOf } from "./theme.ts";
import { chime, snowfall, toggleMusic, toggleSound } from "./sound.ts";
import { FlatGlobe, type Globe } from "./flat.ts";
import { curlyCross } from "./scrollwork.ts";
import { sprinkle, World } from "./world.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $("panel"), toastEl = $("toast");

type Child = Node | string | false | null | undefined;
/** Builds an element. Text always goes in as text, never as HTML. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === "value") (el as HTMLInputElement).value = v as string;
    else if (k === "style") el.style.cssText = v as string;
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  el.append(...kids.filter((c): c is Node | string => Boolean(c)));
  return el;
}

// ---------- storage and server ----------

const KEYS = "quismois:keys";
let memory: Record<string, string> = {};
function keys(): Record<string, string> {
  try { return { ...memory, ...JSON.parse(localStorage.getItem(KEYS) ?? "{}") }; } catch { return memory; }
}
function keepKey(slug: string, key: string) {
  memory = { ...keys(), [slug]: key };
  try { localStorage.setItem(KEYS, JSON.stringify(memory)); } catch { /* private mode: lasts for this visit */ }
}

async function call<T>(path: string, slug?: string, body?: unknown): Promise<T> {
  const key = slug && keys()[slug];
  let res: Response;
  try {
    res = await fetch(`/api/trees${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...(key && { authorization: `Bearer ${key}` }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("No connection. Check your internet, then try again.");
  }
  const data = await res.json().catch(() => ({ error: "The server didn't answer properly. Try again." }));
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data as T;
}

// ---------- shared bits of interface ----------

let toastTimer = 0;
function toast(text: string) {
  toastEl.textContent = text;
  toastEl.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("on"), 4200);
}

function show(...kids: Child[]) {
  if (mode === "gift") tuck(false);
  panel.replaceChildren(...kids.filter((c): c is Node | string => Boolean(c)));
  panel.scrollTop = 0;
  queueMicrotask(() => tried(""));
}
const envelope = $("letter"), quiet = matchMedia("(prefers-reduced-motion: reduce)");
let tucked = false;
/** Folds the card into its letter, or lets it spring out again, so the forest can be enjoyed on its own. */
function tuck(away: boolean, still = false) {
  if (away === tucked) return;
  tucked = away;
  envelope.setAttribute("aria-expanded", String(!away));
  const settleView = () => stage?.focus($("focus"), still);
  /** The card as a small folded slip lying in the envelope. */
  const slip = () => { const p = panel.getBoundingClientRect(), e = envelope.getBoundingClientRect(); return `perspective(1200px) translate(${e.left + e.width / 2 - p.left - p.width / 2}px, ${e.top + e.height * 0.35 - p.top - p.height / 2}px) scale(${(e.width * 0.72) / p.width}, ${(e.height * 0.4) / p.height})`; };
  const root = document.body.classList;
  if (still || quiet.matches) { root.toggle("tucked", away); settleView(); return; }
  if (away) {
    root.add("tucking");
    panel.animate([{ transform: "perspective(1200px) none" }, { transform: "perspective(1200px) translateY(10px) scale(0.94, 0.5) rotateX(-38deg)", offset: 0.4 }, { transform: slip(), opacity: 1 }], { duration: 620, easing: "cubic-bezier(.5, 0, .3, 1)" }).onfinish = () => { root.remove("tucking"); if (tucked) { root.add("tucked"); settleView(); envelope.focus({ preventScroll: true }); } };
    return;
  }
  chime("gift");
  root.add("opening");
  setTimeout(() => {
    root.remove("tucked");
    const from = slip();
    panel.animate([{ transform: from, easing: "cubic-bezier(.2, .7, .3, 1)" }, { transform: "perspective(1200px) translateY(-14px) scale(0.92, 0.46) rotateX(42deg)", offset: 0.5, easing: "cubic-bezier(.3, 1.5, .5, 1)" }, { transform: "perspective(1200px) none" }], { duration: 900 }).onfinish = () => { root.remove("opening"); settle(); };
    settleView();
  }, 420);
}
envelope.addEventListener("click", () => tuck(false));
// A tiny cross worked into the corner of the card's own border.
const cross = h("button", { type: "button", class: "fold", "aria-label": "Fold the card back into its letter", title: "Fold away", onclick: () => tuck(true) });
cross.innerHTML = curlyCross;
panel.after(cross);
const pinCross = () => { cross.style.left = `${panel.offsetLeft + panel.offsetWidth}px`; cross.style.top = `${panel.offsetTop}px`; };
new ResizeObserver(pinCross).observe(panel);
addEventListener("resize", pinCross);
const settle = () => panel.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
const heading = (tag: "h1" | "h2", text: string) => h(tag, { tabindex: "-1" }, text);

function picker<T extends string>(label: string, name: string, options: readonly Option[], value: T, pick: (id: T) => void, thumb?: (o: Option) => Node) {
  const now = h("span", { class: "now" }, options.find((o) => o.id === value)!.name);
  const swatches = Boolean(options[0].hex || thumb);
  return h("fieldset", { class: swatches ? "swatches" : "chips" },
    h("legend", {}, label, swatches && now),
    ...options.map((o) => h("label", { title: swatches ? o.name : undefined },
      h("input", {
        type: "radio", name, value: o.id, "aria-label": o.name, ...(o.id === value && { checked: true }),
        onchange: () => { now.textContent = o.name; pick(o.id as T); },
      }),
      thumb ? thumb(o) : h("span", o.hex ? { style: `background:${o.hex}` } : {}, o.hex ? "" : o.name))));
}

async function busy(button: HTMLButtonElement, label: string, work: () => Promise<void>) {
  const before = button.textContent!;
  button.disabled = true;
  button.textContent = label;
  try { await work(); } catch (e) { toast((e as Error).message); }
  button.disabled = false;
  button.textContent = before;
}

function clockText(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)), days = Math.floor(s / 86400);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${days ? `${days}d ` : ""}${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const any = <T extends readonly Option[]>(list: T) => list[Math.floor(Math.random() * list.length)].id as T[number]["id"];

// ---------- the globe ----------

const world = new World();
const dress = (color: TreeStyle["color"]) => { applyTheme(color); world.paint(themeOf(color)); };
let stage: Globe | undefined;
let ready: Promise<void>;
/** A page saved from before an update can ask for files that are gone. Loading it afresh, once, puts that right. */
function fetchAgain(e: unknown): never {
  const [came] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (navigator.onLine && came && came.type !== "reload") location.reload();
  throw e;
}

function useGlobe(globe: Globe) {
  stage = globe;
  globe.onNight = (k) => world.setNight(k);
  globe.onAlign = (x, y, middle, radius) => world.align(x, y, middle, radius);
  globe.isScenery = (x, y) => world.hover(x, y);
  globe.onMiss = (x, y) => { const c = world.at(x, y); if (c) { world.poke(c, x, y); tried("poke"); } else { world.touch(x, y); tried("snow"); } };
  globe.onSpin = () => tried("spin");
  globe.onTree = (x, y) => { globe.jiggle(); sprinkle(x, y, 14, 110); chime("tree"); tried("tree"); if (mode === "home") lightOne(); };
  globe.onPick = (i) => { if (mode === "tree" && canOpen()) void openGift(i); };
  globe.focus($("focus"), true);
  document.body.classList.add("ready");
}

/** The painted globe, for a phone whose 3D is missing, switched off, or gives out part way. */
function goFlat(why: unknown) {
  if (stage instanceof FlatGlobe) return;
  console.warn("Using the painted globe:", why);
  document.body.classList.add("flat");
  done.add("spin");
  useGlobe(new FlatGlobe($("stage")));
  if (tree) { stage!.setTree(tree.style, tree.name); stage!.setGifts(tree.gifts, false); light(true); } else if (mode === "home") { stage!.setTree(plan.style, plan.name.trim() || "Your name"); stage!.setGifts(SAMPLE.map((look) => ({ look, opened: false })), false); stage!.setLight(candles, false, true); }
}

function loadStage() {
  const letters = document.fonts?.load("italic 60px Fondamento").catch(() => []);
  ready = Promise.all([import("./stage.ts").catch(fetchAgain), letters])
    .then(([{ Stage }]) => { const globe = new Stage($<HTMLCanvasElement>("stage")); globe.onLost = () => goFlat("the 3D drawing was lost"); useGlobe(globe); })
    .catch(goFlat);
  setInterval(() => { if (stage) stage.look = world.lean; }, 50);
  return ready;
}

// ---------- things to try ----------

/** One small invitation at a time, under the globe. Doing it brings up the next. */
const TIPS = [["tree", "Tap the tree to light a candle"], ["spin", "Drag the globe to spin it"], ["snow", "Tap the snow to call the wolves"], ["poke", "Tap Santa when he flies by"], ["snowfall", "Press Snow for a blizzard"]];
const tip = h("p", { id: "tip" });
document.body.append(tip);
const done = new Set<string>();
function tried(id: string) {
  done.add(id);
  const next = TIPS.find(([k]) => !done.has(k));
  tip.classList.toggle("on", Boolean(next) && (mode === "home" || mode === "tree"));
  const text = next?.[0] === "tree" && mode === "tree" ? "Tap the tree to shake off some snow" : next?.[1];
  if (text && tip.textContent !== text) { tip.textContent = text; tip.animate([{ scale: 0.7, opacity: 0 }, { scale: 1.06, opacity: 1 }, { scale: 1 }], 420); }
}

// ---------- home ----------

let candles = 0, relight = 0;
/** On the front page every tap lights a candle, so people see what a full circle does. */
function lightOne() {
  if (candles >= FULL_CIRCLE) return;
  candles++;
  stage?.setLight(candles, candles === FULL_CIRCLE);
  if (candles < FULL_CIRCLE) return;
  toast("A full circle! That's what twelve gifts do to your tree.");
  chime("lights");
  relight = window.setTimeout(() => { if (mode === "home") { candles = 3; stage?.setLight(candles, false); } }, 9000);
}


let mode: "home" | "tree" | "gift" | "letter" = "home";
const plan: { name: string; style: TreeStyle } = {
  name: "", style: { shape: "feather", color: "moss", lights: "candle", ornament: "keepsakes", topper: "star" },
};

const SAMPLE: GiftLook[] = [
  { shape: "cube", pattern: "tartan", paper: "holly", ribbon: "gold", topping: "bow" },
  { shape: "round", pattern: "stripes", paper: "cream", ribbon: "red", topping: "holly" },
  { shape: "tall", pattern: "foil", paper: "fir", ribbon: "gold", topping: "bell" },
  { shape: "flat", pattern: "flakes", paper: "navy", ribbon: "silver", topping: "bow" },
  { shape: "cube", pattern: "gingham", paper: "holly", ribbon: "ivory", topping: "pompom" },
  { shape: "cube", pattern: "stars", paper: "fir", ribbon: "red", topping: "bow" },
  { shape: "tall", pattern: "dots", paper: "cream", ribbon: "green", topping: "holly" },
];

function home() {
  mode = "home";
  dress(plan.style.color);
  document.title = "Quismois";
  void ready.then(() => {
    if (mode !== "home") return;
    stage?.setPreview(null);
    stage?.setTree(plan.style, plan.name || "Your name");
    stage?.setGifts(SAMPLE.map((look) => ({ look, opened: false })), false);
    clearTimeout(relight);
    candles = SAMPLE.length;
    stage?.setLight(candles, false, true);
  });
  // The button answers first, and the tree follows a moment later.
  let due = 0;
  const redraw = () => { clearTimeout(due); due = window.setTimeout(() => { if (mode === "home") stage?.setTree(plan.style, plan.name.trim() || "Your name"); }, 24); };
  const set = <K extends keyof TreeStyle>(k: K) => (id: TreeStyle[K]) => { plan.style[k] = id; if (k === "color") dress(plan.style.color); redraw(); };
  const mine = Object.keys(keys()).at(-1);
  const submit = h("button", { class: "main" }, "Plant my tree");

  show(
    heading("h1", "Plant a tree. Gather gifts."),
    h("p", { class: "lede" }, "Friends wrap presents and hide letters inside. Nobody can open them until the 25th begins."),
    mine && h("p", {}, h("a", { href: `/t/${mine}`, onclick: go }, "Go to my tree")),
    h("form", {
      onsubmit: (e: Event) => {
        e.preventDefault();
        void busy(submit, "Planting…", async () => {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          const { slug, key } = await call<{ slug: string; key: string }>("", undefined, { name: plan.name, style: plan.style, tz });
          keepKey(slug, key);
          fresh = true;
          history.pushState(null, "", `/t/${slug}`);
          await route();
        });
      },
    },
      h("label", { class: "field" }, "Your name",
        h("input", { type: "text", required: true, maxlength: MAX_NAME, autocomplete: "given-name", value: plan.name,
          oninput: (e: Event) => { plan.name = (e.target as HTMLInputElement).value; stage?.writePlaque(plan.name.trim() || "Your name"); } })),
      picker("Tree", "shape", TREE.shape, plan.style.shape, set("shape")),
      picker("Colour", "color", TREE.color, plan.style.color, set("color")),
      picker("Lights", "lights", TREE.lights, plan.style.lights, set("lights")),
      picker("Ornaments", "ornament", TREE.ornament, plan.style.ornament, set("ornament")),
      picker("On top", "topper", TREE.topper, plan.style.topper, set("topper")),
      h("div", { class: "actions stick" }, submit)));
}

// ---------- a tree ----------

let slug = "";
let tree: TreeView | undefined;
let skew = 0; // server clock minus this device's clock
let lit = false;
let fresh = false;
let poll = 0;

const now = () => Date.now() + skew;
const unlocked = () => Boolean(tree && now() >= tree.unlockAt);
const canOpen = () => Boolean(tree?.owner && unlocked());
const possessive = (name: string) => `${name}'s`;

async function refresh(first = false) {
  const asked = slug;
  const next = await call<TreeView>(`/${asked}`, asked);
  if (asked !== slug) return;
  skew = next.now - Date.now();
  const grew = tree && next.gifts.length > tree.gifts.length;
  // A gift opened a moment ago may not be in this answer yet.
  if (tree) next.gifts.forEach((g, i) => { g.opened ||= Boolean(tree!.gifts[i]?.opened); });
  tree = next;
  stage?.setGifts(tree.gifts, !first);
  light(first);
  if (grew && !first && mode === "tree") { chime("gift"); toast("A new gift just arrived."); }
  if (mode === "tree") treePanel();
}

function light(instant = false) {
  if (!tree) return;
  const full = unlocked() || tree.gifts.length >= FULL_CIRCLE;
  if (full && !lit && !instant) chime("lights");
  lit = full;
  stage?.setLight(tree.gifts.length, full, instant);
}

async function openTree(at: string) {
  const key = location.hash.match(/^#key=([a-z0-9_]{32})$/)?.[1];
  if (key) { keepKey(at, key); history.replaceState(null, "", location.pathname); }
  slug = at; tree = undefined; lit = false; mode = "tree";
  show(h("p", { class: "lede" }, "Finding the tree…"));
  try {
    const [view] = await Promise.all([call<TreeView>(`/${at}`, at), ready]);
    if (slug !== at) return;
    skew = view.now - Date.now();
    tree = view;
  } catch (e) {
    const gone = (e as { status?: number }).status === 404;
    show(
      heading("h1", gone ? "There's no tree here" : "The tree didn't load"),
      h("p", { class: "lede" }, gone ? "Check the link, or ask your friend to send it again." : (e as Error).message),
      h("div", { class: "actions" },
        !gone && h("button", { class: "main", onclick: () => void openTree(at) }, "Try again"),
        h("a", { class: gone ? "main" : "", href: "/", onclick: go }, "Plant your own tree")));
    return;
  }
  document.title = `${possessive(tree.name)} tree`;
  dress(tree.style.color);
  stage?.setPreview(null);
  stage?.setTree(tree.style, tree.name);
  stage?.setGifts(tree.gifts, false);
  light(true);
  if (fresh) { fresh = false; sharePanel(true); } else treePanel();
  settle();
  void hangPicture();
}

function treePanel() {
  if (!tree) return;
  mode = "tree";
  const t = tree, open = unlocked(), count = t.gifts.length, left = FULL_CIRCLE - count;
  const waiting = t.gifts.filter((g) => !g.opened).length;
  const had = panel.contains(document.activeElement) ? document.activeElement?.id : "";
  const circle = count === 0 ? "The snow is still empty."
    : left > 0 ? `${plural(count, "gift")} so far. ${left} more and every candle is lit.`
    : `${plural(count, "gift")}, and ${count < MAX_GIFTS ? "every candle is lit. Now they're climbing the tree." : "they've reached the peak. This tree is full!"}`;
  const actions: Child[] = [];

  if (t.owner) {
    if (open && count) actions.push(h("button", { id: "act", class: "main", onclick: () => void openNext() }, waiting ? (waiting === count ? "Open the first gift" : "Open the next gift") : "Read them again"));
    actions.push(h("button", { id: "share", class: open && count ? "plain" : "main", onclick: () => { sharePanel(); settle(); } }, "Share my tree"));
  } else {
    if (count < MAX_GIFTS) actions.push(h("button", { id: "act", class: "main", onclick: () => { wrapPanel(); settle(); } }, "Leave a gift"));
    actions.push(h("a", { href: "/", onclick: go }, "Plant your own tree"));
  }

  show(
    heading("h1", t.owner ? "Your tree" : `${possessive(t.name)} tree`),
    open
      ? h("p", { class: "lede" }, t.owner
          ? (count ? (waiting ? `Merry Christmas, ${t.name}! ${plural(waiting, "gift")} waiting for you.` : `Every gift is open. Merry Christmas, ${t.name}!`) : `Merry Christmas, ${t.name}! There's still time to share your link.`)
          : `Merry Christmas! ${t.name} can open gifts now, and you can still leave one.`)
      : h("p", { class: "lede" }, circle),
    !open && h("p", { class: "countdown" }, h("strong", { id: "clock", role: "timer" }, clockText(t.unlockAt - now())), t.owner ? "until you can open them" : `until ${t.name} can open them`),
    count >= MAX_GIFTS && !t.owner && h("p", {}, "No more gifts fit, but you can plant a tree of your own."),
    h("div", { class: "actions" }, ...actions));
  if (had) document.getElementById(had)?.focus({ preventScroll: true });
}

function copier(label: string, text: string, cls: string) {
  return h("button", {
    type: "button", class: cls,
    onclick: async (e: Event) => {
      const b = e.currentTarget as HTMLButtonElement;
      try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; setTimeout(() => { b.textContent = label; }, 1800); }
      catch { prompt("Copy this link:", text); }
    },
  }, label);
}

/** Paints the picture this tree's link shows in chats and statuses, the first time its owner is here. */
let painting = "";
async function hangPicture() {
  const at = slug, t = tree, key = keys()[at];
  if (!t?.owner || t.card || !key || !stage || painting === at) return;
  painting = at;
  try {
    const { postcard } = await import("./postcard.ts");
    const blob = await postcard(stage, t.style, `${possessive(t.name)} tree`, "Leave me a gift to open at midnight on the 25th.");
    if (!blob || slug !== at) return;
    const res = await fetch(`/api/trees/${at}/card.jpg`, { method: "POST", headers: { "content-type": "image/jpeg", authorization: `Bearer ${key}` }, body: blob });
    if (res.ok && tree && slug === at) { tree.card = ((await res.json()) as { card: number }).card; if (document.getElementById("share")) sharePanel(); }
  } catch { /* The link still works, with the site's own picture. */ } finally { painting = ""; if (slug === at) shareReady(); }
}
/** Chat apps remember the first picture they see for a link, so the link waits until its picture is up. */
function shareReady() {
  document.getElementById("share")?.removeAttribute("inert");
  if (!tree?.card) document.getElementById("postcard")?.replaceChildren();
}
function showPicture() {
  const spot = document.getElementById("postcard");
  if (spot && tree?.card) spot.replaceChildren(h("img", { src: `/api/trees/${slug}/card.jpg?v=${tree.card}`, width: 1200, height: 630, alt: "The picture people see with your link" }), h("figcaption", {}, "This picture shows up with your link."));
}

function sharePanel(planted = false) {
  mode = "letter"; // keeps live updates from replacing this panel
  // Chat apps remember a link's first picture for days. The ending changes when the picture does, so they always fetch the right one.
  const plain = `${location.origin}/t/${slug}`, link = tree?.card ? `${plain}?p=${tree.card.toString(36).slice(-5)}` : plain;
  const text = `I planted a Christmas tree. Leave me a gift to open at midnight on the 25th: ${link}`;
  // People also copy the address straight from the browser.
  if (location.pathname === `/t/${slug}`) history.replaceState(null, "", link);
  const native = "share" in navigator;
  show(
    heading("h2", planted ? "Your tree is planted" : "Share your tree"),
    h("p", {}, "Send this link to friends. Each gift lights a candle, and twelve light the whole tree. After that they climb to a peak around it."),
    h("output", { class: "link" }, link.replace(/^https?:\/\//, "")),
    h("div", { class: "actions", id: "share", inert: planted },
      copier("Copy link", link, "main"),
      h("a", { class: "plain", target: "_blank", rel: "noopener", href: `https://wa.me/?text=${encodeURIComponent(text)}` }, "WhatsApp"),
      native && h("button", { class: "plain", onclick: () => void navigator.share({ text: text.replace(` ${link}`, ""), url: link }).catch(() => {}) }, "More")),
    h("figure", { id: "postcard" }, planted && h("figcaption", {}, "Painting the picture for your link…")),
    h("div", { class: "note" },
      h("h3", {}, "Keep your key"),
      h("p", {}, "Only this browser can open your gifts right now. Save your private link to open them on another device, or in case you clear your history. Don't share it."),
      copier("Copy private link", `${plain}#key=${keys()[slug] ?? ""}`, "plain")),
    h("button", { class: "text", onclick: () => { treePanel(); settle(); } }, "Back to my tree"));
  showPicture();
  if (planted) setTimeout(shareReady, 10_000);
}

// ---------- leaving a gift ----------

const surprise = (): GiftLook => ({ shape: any(GIFT.shape), pattern: any(GIFT.pattern), paper: any(GIFT.paper), ribbon: any(GIFT.ribbon), topping: any(GIFT.topping) });
let look: GiftLook = surprise();
let letter: Letter = { stationery: any(LETTER.stationery), hand: "wobbly", from: "", message: "" };

function wrapPanel() {
  mode = "gift";
  const name = tree!.name;
  stage?.setPreview(look);
  const patterns = () => picker("Paper", "pattern", GIFT.pattern, look.pattern, (id) => { look.pattern = id; stage?.setPreview(look); }, (o) => {
    const c = h("canvas", { width: 96, height: 96 }), g = c.getContext("2d")!;
    paintPaper(g, 96, o.id as GiftLook["pattern"], hexOf(GIFT.paper, look.paper));
    if (o.id === "foil") {
      const shine = g.createLinearGradient(0, 0, 96, 96);
      [[0, "#fff0"], [0.4, "#fff0"], [0.5, "#ffffffb0"], [0.6, "#fff0"], [1, "#0003"]].forEach(([at, c2]) => shine.addColorStop(at as number, c2 as string));
      g.fillStyle = shine; g.fillRect(0, 0, 96, 96);
    }
    return c;
  });
  let paperRow = patterns();
  show(
    h("div", { class: "row" }, heading("h2", `Wrap a gift for ${name}`), h("button", { type: "button", class: "text", onclick: () => { look = surprise(); wrapPanel(); } }, "Surprise me")),
    h("form", { onsubmit: (e: Event) => { e.preventDefault(); letterPanel(); settle(); } },
      picker("Box", "shape", GIFT.shape, look.shape, (id) => { look.shape = id; stage?.setPreview(look); }),
      picker("Colour", "paper", GIFT.paper, look.paper, (id) => {
        look.paper = id; stage?.setPreview(look);
        const next = patterns(); paperRow.replaceWith(next); paperRow = next;
      }),
      paperRow,
      picker("Ribbon", "ribbon", GIFT.ribbon, look.ribbon, (id) => { look.ribbon = id; stage?.setPreview(look); }),
      picker("On top", "topping", GIFT.topping, look.topping, (id) => { look.topping = id; stage?.setPreview(look); }),
      h("div", { class: "actions stick" },
        h("button", { class: "main" }, "Write the letter"),
        h("button", { type: "button", class: "text", onclick: () => { stage?.setPreview(null); treePanel(); settle(); } }, "Cancel"))));
}

function letterPanel() {
  mode = "gift";
  const name = tree!.name;
  const send = h("button", { class: "main" }, "Put it under the tree");
  const left = h("span", { class: "left" });
  const count = () => { const n = MAX_MESSAGE - letter.message.length; left.textContent = n < 200 ? `${n} characters left` : ""; };
  const area = h("textarea", {
    required: true, maxlength: MAX_MESSAGE, rows: 7, "aria-label": `Your letter to ${name}`, placeholder: "Write your wishes here",
    value: letter.message, oninput: (e: Event) => { letter.message = (e.target as HTMLTextAreaElement).value; count(); },
  });
  const from = h("label", { class: "from" }, "From", h("input", { type: "text", maxlength: MAX_FROM, placeholder: "blank stays secret", value: letter.from, oninput: (e: Event) => { letter.from = (e.target as HTMLInputElement).value; } }));
  const sheet = letterPage(letter, h("p", {}, `Dear ${name},`), area, from);
  count();
  show(
    heading("h2", "Write your letter"),
    h("form", {
      onsubmit: (e: Event) => {
        e.preventDefault();
        void busy(send, "Sending…", async () => {
          const at = slug;
          const { index } = await call<{ index: number }>(`/${at}/gifts`, at, { look, letter });
          if (at !== slug || !tree) return;
          const sent = look;
          letter = { ...letter, message: "" };
          look = surprise();
          sentPanel();
          settle();
          chime("gift");
          await stage?.deliver(sent, index);
          await refresh().catch(() => {});
        });
      },
    },
      sheet, left,
      picker("Card", "stationery", LETTER.stationery, letter.stationery, (id) => { letter.stationery = id; restyle(sheet, letter); }, (o) => { const s = h("span", { class: "thumb" }); s.innerHTML = designOf(o.id as Letter["stationery"]).cover(); return s; }),
      picker("Lettering", "hand", LETTER.hand, letter.hand, (id) => { letter.hand = id; restyle(sheet, letter); }),
      h("div", { class: "actions stick" }, send,
        h("button", { type: "button", class: "text", onclick: () => { wrapPanel(); settle(); } }, "Back"))));
}

function sentPanel() {
  mode = "letter";
  const name = tree!.name;
  show(
    heading("h2", "Your gift is under the tree"),
    h("p", {}, unlocked() ? `${name} can open it now.` : `Your letter stays sealed until ${name} opens it at midnight on the 25th.`),
    h("div", { class: "actions" },
      h("a", { class: "main", href: "/", onclick: go }, "Plant your own tree"),
      h("button", { class: "plain", onclick: () => { treePanel(); settle(); } }, `See ${possessive(name)} tree`)));
}

// ---------- opening gifts ----------

let opening = false;
let reread = 0;

function openNext(after = -1) {
  const gifts = tree!.gifts;
  let i = gifts.findIndex((g) => !g.opened);
  if (i < 0) { i = after >= 0 ? (after + 1) % gifts.length : reread % gifts.length; reread = i + 1; }
  return openGift(i);
}

async function openGift(i: number) {
  if (opening || !tree) return;
  opening = true;
  mode = "letter";
  try {
    const got = await call<Letter>(`/${slug}/gifts/${i}/open`, slug, {});
    show(h("p", { class: "lede" }, "Untying the ribbon…"));
    await stage?.putBack();
    await stage?.open(i);
    chime("open");
    tree.gifts[i].opened = true;
    readCard(got, i);
  } catch (e) {
    toast((e as Error).message);
    await stage?.putBack();
    treePanel();
  }
  opening = false;
}

function readCard(l: Letter, i: number) {
  const t = tree!, waiting = t.gifts.filter((g) => !g.opened).length;
  const back = async () => { await stage?.putBack(); treePanel(); settle(); };
  const next = t.gifts.length > 1 ? { label: waiting ? `Open the next gift (${waiting} left)` : "Read the next one", run: () => void openNext(i) } : null;
  leapCard(l, t.name, stage?.heldPoint() ?? { x: innerWidth / 2, y: innerHeight / 2 }, next, () => void back());
}

// ---------- getting around ----------

function go(e: Event) {
  const a = (e.currentTarget as HTMLAnchorElement), m = e as MouseEvent;
  if (m.metaKey || m.ctrlKey || m.shiftKey) return;
  e.preventDefault();
  history.pushState(null, "", a.href);
  void route();
}

async function route() {
  document.querySelectorAll<HTMLDialogElement>("dialog.leap").forEach((d) => { d.close(); d.remove(); });
  await stage?.putBack();
  const at = location.pathname.match(/^\/t\/([a-z0-9_]{8})\/?$/)?.[1];
  // The front page opens on the forest alone; a tree opens on its card, because there is something to do.
  tuck(!at, true);
  if (at) return openTree(at);
  slug = ""; tree = undefined;
  home();
}

addEventListener("popstate", () => void route());
addEventListener("hashchange", () => void route());
document.querySelector(".wordmark")!.addEventListener("click", go);
$("help").addEventListener("click", () => { const how = $<HTMLDialogElement>("how"); how.showModal(); how.scrollTop = 0; });
$("snowfall").addEventListener("click", () => { stage?.shake(); world.gust(); snowfall(); tried("snowfall"); });
for (const [id, toggle] of [["sound", toggleSound], ["music", toggleMusic]] as const) $(id).addEventListener("click", (e) => (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(toggle())));

let wasOpen = false;
setInterval(() => {
  if (!tree) { wasOpen = false; return; }
  const clock = document.getElementById("clock");
  if (clock) clock.textContent = clockText(tree.unlockAt - now());
  const open = unlocked();
  if (open && !wasOpen && clock) { light(); if (mode === "tree") treePanel(); }
  else if (open && !lit) light();
  wasOpen = open;
}, 250);

const POLL_MS = 20_000;
setInterval(() => {
  if (!tree || document.hidden || opening || mode === "gift") return;
  if (Date.now() - poll < POLL_MS) return;
  poll = Date.now();
  void refresh().catch(() => {});
}, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) poll = 0; });

void loadStage();
void route();
