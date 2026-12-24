import "@fontsource/caprasimo/latin.css";
import "@fontsource-variable/figtree/wght.css";
import "@fontsource/caveat/latin-600.css";
import "@fontsource/shadows-into-light/latin.css";
import "@fontsource/homemade-apple/latin.css";
import "@fontsource/special-elite/latin.css";
import {
  FULL_CIRCLE, GIFT, hexOf, LETTER, MAX_FROM, MAX_GIFTS, MAX_MESSAGE, MAX_NAME, TREE,
  type GiftLook, type Letter, type Option, type TreeStyle, type TreeView,
} from "../shared/options.ts";
import { paintPaper } from "./build.ts";
import { chime, toggleMusic } from "./sound.ts";
import type { Stage } from "./stage.ts";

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

function show(kind: "open" | "sheet", ...kids: Child[]) {
  panel.className = kind;
  panel.replaceChildren(...kids.filter((c): c is Node | string => Boolean(c)));
  panel.scrollTop = 0;
}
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

let stage: Stage | undefined;
let ready: Promise<void>;
function loadStage() {
  ready = Promise.all([import("./stage.ts"), document.fonts.load("60px Caprasimo").catch(() => [])]).then(([{ Stage }]) => {
    stage = new Stage($<HTMLCanvasElement>("stage"));
    stage.focus($("focus"), true);
    stage.onPick = (i) => { if (mode === "tree" && canOpen()) void openGift(i); };
    document.body.classList.add("ready");
  }).catch(() => toast("This browser can't draw the 3D globe, but everything else still works."));
  return ready;
}

// ---------- home ----------

let mode: "home" | "tree" | "gift" | "letter" = "home";
const plan: { name: string; style: TreeStyle } = {
  name: "", style: { shape: "tiered", color: "pine", lights: "rainbow", ornament: "baubles", topper: "star" },
};

const SAMPLE: GiftLook[] = [
  { shape: "cube", pattern: "dots", paper: "holly", ribbon: "ivory", topping: "bow" },
  { shape: "round", pattern: "stripes", paper: "sky", ribbon: "red", topping: "holly" },
  { shape: "tall", pattern: "foil", paper: "lilac", ribbon: "gold", topping: "bell" },
  { shape: "flat", pattern: "tartan", paper: "fir", ribbon: "gold", topping: "bow" },
  { shape: "cube", pattern: "flakes", paper: "navy", ribbon: "silver", topping: "pompom" },
  { shape: "cube", pattern: "gingham", paper: "butter", ribbon: "red", topping: "bow" },
  { shape: "tall", pattern: "stars", paper: "rose", ribbon: "ivory", topping: "pompom" },
];

function home() {
  mode = "home";
  document.title = "Quismois";
  void ready.then(() => {
    if (mode !== "home") return;
    stage?.setPreview(null);
    stage?.setTree(plan.style, plan.name || "Your name");
    stage?.setGifts(SAMPLE.map((look) => ({ look, opened: false })), false);
    stage?.setLight(SAMPLE.length, false, true);
  });
  const redraw = () => stage?.setTree(plan.style, plan.name.trim() || "Your name");
  const set = <K extends keyof TreeStyle>(k: K) => (id: TreeStyle[K]) => { plan.style[k] = id; redraw(); };
  const mine = Object.keys(keys()).at(-1);
  const submit = h("button", { class: "main" }, "Plant my tree");

  show("open",
    heading("h1", "Plant a tree. See who leaves a gift."),
    h("p", { class: "lede" }, "Friends wrap presents and hide letters inside. Nobody can open them until the 25th begins."),
    mine && h("p", {}, h("a", { href: `/t/${mine}`, onclick: go }, "Go to my tree")),
    h("form", {
      class: "card",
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
  show("open", h("p", { class: "lede" }, "Finding the tree…"));
  try {
    const [view] = await Promise.all([call<TreeView>(`/${at}`, at), ready]);
    if (slug !== at) return;
    skew = view.now - Date.now();
    tree = view;
  } catch (e) {
    const gone = (e as { status?: number }).status === 404;
    show("open",
      heading("h1", gone ? "There's no tree here" : "The tree didn't load"),
      h("p", { class: "lede" }, gone ? "Check the link, or ask your friend to send it again." : (e as Error).message),
      h("div", { class: "actions" },
        !gone && h("button", { class: "main", onclick: () => void openTree(at) }, "Try again"),
        h("a", { class: gone ? "main" : "", href: "/", onclick: go }, "Plant your own tree")));
    return;
  }
  document.title = `${possessive(tree.name)} tree`;
  stage?.setPreview(null);
  stage?.setTree(tree.style, tree.name);
  stage?.setGifts(tree.gifts, false);
  light(true);
  if (fresh) { fresh = false; sharePanel(true); } else treePanel();
  settle();
}

function treePanel() {
  if (!tree) return;
  mode = "tree";
  const t = tree, open = unlocked(), count = t.gifts.length, left = FULL_CIRCLE - count;
  const waiting = t.gifts.filter((g) => !g.opened).length;
  const had = panel.contains(document.activeElement) ? document.activeElement?.id : "";
  const circle = count === 0 ? "The snow is still empty."
    : left > 0 ? `${plural(count, "gift")} so far. ${left} more to light the whole tree.`
    : `${plural(count, "gift")}, and the tree is fully lit.`;
  const actions: Child[] = [];

  if (t.owner) {
    if (open && count) actions.push(h("button", { id: "act", class: "main", onclick: () => void openNext() }, waiting ? (waiting === count ? "Open the first gift" : "Open the next gift") : "Read them again"));
    actions.push(h("button", { id: "share", class: open && count ? "plain" : "main", onclick: () => { sharePanel(); settle(); } }, "Share my tree"));
  } else {
    if (count < MAX_GIFTS) actions.push(h("button", { id: "act", class: "main", onclick: () => { wrapPanel(); settle(); } }, "Leave a gift"));
    actions.push(h("a", { href: "/", onclick: go }, "Plant your own tree"));
  }

  show("open",
    heading("h1", t.owner ? "Your tree" : `${possessive(t.name)} tree`),
    open
      ? h("p", { class: "lede" }, t.owner
          ? (count ? (waiting ? `Merry Christmas, ${t.name}! ${plural(waiting, "gift")} waiting for you.` : `Every gift is open. Merry Christmas, ${t.name}!`) : `Merry Christmas, ${t.name}! There's still time to share your link.`)
          : `Merry Christmas! ${t.name} can open gifts now, and you can still leave one.`)
      : h("p", { class: "lede" }, circle),
    !open && h("p", { class: "countdown" }, h("strong", { id: "clock", role: "timer" }, clockText(t.unlockAt - now())), t.owner ? "until you can open them" : `until ${t.name} can open them`),
    count >= MAX_GIFTS && !t.owner && h("p", {}, "This tree is full, so no more gifts fit."),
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

function sharePanel(planted = false) {
  mode = "letter"; // keeps live updates from replacing this panel
  const link = `${location.origin}/t/${slug}`;
  const text = `I planted a Christmas tree. Leave me a gift to open at midnight on the 25th: ${link}`;
  const native = "share" in navigator;
  show("sheet",
    heading("h2", planted ? "Your tree is planted" : "Share your tree"),
    h("p", {}, "Send this link to friends. Twelve gifts light the whole tree."),
    h("output", { class: "link" }, link.replace(/^https?:\/\//, "")),
    h("div", { class: "actions" },
      copier("Copy link", link, "main"),
      h("a", { class: "plain", target: "_blank", rel: "noopener", href: `https://wa.me/?text=${encodeURIComponent(text)}` }, "WhatsApp"),
      native && h("button", { class: "plain", onclick: () => void navigator.share({ text: text.replace(` ${link}`, ""), url: link }).catch(() => {}) }, "More")),
    h("div", { class: "note" },
      h("h3", {}, "Keep your key"),
      h("p", {}, "Only this browser can open your gifts right now. Save your private link to open them on another device, or in case you clear your history. Don't share it."),
      copier("Copy private link", `${link}#key=${keys()[slug] ?? ""}`, "plain")),
    h("button", { class: "text", onclick: () => { treePanel(); settle(); } }, "Back to my tree"));
}

// ---------- leaving a gift ----------

const surprise = (): GiftLook => ({ shape: any(GIFT.shape), pattern: any(GIFT.pattern), paper: any(GIFT.paper), ribbon: any(GIFT.ribbon), topping: any(GIFT.topping) });
let look: GiftLook = surprise();
let letter: Letter = { stationery: "cream", hand: "caveat", from: "", message: "" };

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
  show("sheet",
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

const paperStyle = (l: { stationery: Letter["stationery"] }) => `--paper:${hexOf(LETTER.stationery, l.stationery)}`;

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
  const sheet = h("div", { class: `letter ${letter.hand}`, style: paperStyle(letter) },
    h("p", {}, `Dear ${name},`), area,
    h("label", {}, "From", h("input", { type: "text", maxlength: MAX_FROM, placeholder: "leave blank to stay secret", value: letter.from, oninput: (e: Event) => { letter.from = (e.target as HTMLInputElement).value; } })));
  count();
  show("sheet",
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
      picker("Stationery", "stationery", LETTER.stationery, letter.stationery, (id) => { letter.stationery = id; sheet.style.cssText = paperStyle(letter); }),
      picker("Handwriting", "hand", LETTER.hand, letter.hand, (id) => { letter.hand = id; sheet.className = `letter ${id}`; }),
      h("div", { class: "actions stick" }, send,
        h("button", { type: "button", class: "text", onclick: () => { wrapPanel(); settle(); } }, "Back to the box"))));
}

function sentPanel() {
  mode = "letter";
  const name = tree!.name;
  show("sheet",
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
    show("open", h("p", { class: "lede" }, "Untying the ribbon…"));
    await stage?.putBack();
    await stage?.open(i);
    chime("open");
    tree.gifts[i].opened = true;
    readPanel(got, i);
    settle();
  } catch (e) {
    toast((e as Error).message);
    await stage?.putBack();
    treePanel();
  }
  opening = false;
}

function readPanel(l: Letter, i: number) {
  const t = tree!, waiting = t.gifts.filter((g) => !g.opened).length;
  const back = async () => { await stage?.putBack(); treePanel(); settle(); };
  show("sheet reading" as "sheet",
    h("article", { class: `letter ${l.hand}`, style: paperStyle(l) },
      heading("h2", `Dear ${t.name},`),
      h("p", { class: "body" }, l.message),
      h("p", { class: "from" }, l.from ? `From ${l.from}` : "From someone who's keeping it a secret")),
    h("div", { class: "actions stick" },
      t.gifts.length > 1 && h("button", { class: "main", onclick: () => void openNext(i) }, waiting ? `Open the next gift (${waiting} left)` : "Read the next one"),
      h("button", { class: t.gifts.length > 1 ? "text" : "main", onclick: () => void back() }, "Back to my tree")));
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
  await stage?.putBack();
  const at = location.pathname.match(/^\/t\/([a-z0-9_]{8})\/?$/)?.[1];
  if (at) return openTree(at);
  slug = ""; tree = undefined;
  home();
}

addEventListener("popstate", () => void route());
addEventListener("hashchange", () => void route());
document.querySelector(".wordmark")!.addEventListener("click", go);
$("help").addEventListener("click", () => $<HTMLDialogElement>("how").showModal());
$("shake").addEventListener("click", () => stage?.shake());
$("sound").addEventListener("click", (e) => (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(toggleMusic())));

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
