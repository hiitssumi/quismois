// The card that leaps out of an opened gift, and the letter page inside it.
import type { Letter } from "../shared/options.ts";
import { castOf, designOf } from "./paper.ts";
import { sprinkle } from "./world.ts";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};
/** For our own drawings only. Anything a person typed goes in as a text node. */
const art = (cls: string, svg: string) => { const d = make("div", cls); d.innerHTML = svg; return d; };

type Style = Pick<Letter, "stationery" | "hand">;
const dress = (id: Style["stationery"]) => {
  const d = designOf(id), sides = (at: "tl" | "bl") => (d[at] ? [art(`fl ${at}`, d[at]), art(`fl ${at.replace("l", "r")}`, d[at])] : []);
  return [...sides("tl"), ...sides("bl"), art("cr top", d.top), art("cr bottom", d.bottom)];
};

/** The letter itself, for writing and for reading, with the trimmings of the chosen card. */
export function letterPage(style: Style, ...body: Node[]) {
  const sheet = make("div", "", make("div", "blob", ...body));
  restyle(sheet, style);
  return sheet;
}

export function restyle(sheet: HTMLElement, style: Style) {
  sheet.className = `groovy s-${style.stationery} h-${style.hand}`;
  sheet.querySelectorAll(":scope > .fl, :scope > .cr").forEach((e) => e.remove());
  sheet.prepend(...dress(style.stationery));
}

function leapers(id: Letter["stationery"], at: { x: number; y: number }, host: HTMLElement) {
  if (calm.matches) return;
  const kinds = castOf(id), cast = Array.from({ length: 9 }, (_, i) => kinds[i % kinds.length]);
  cast.forEach((s, i) => {
    const d = art("leaper", s), side = i % 2 ? 1 : -1, far = innerWidth * (0.22 + (i % 4) * 0.1), up = innerHeight * (0.3 + ((i * 7) % 5) * 0.07);
    host.prepend(d);
    const face = (i % 3 === 1 ? 1 : side), move = (x: number, y: number, r: number, k: number) => `translate(-50%,-50%) translate(${at.x + x}px, ${at.y + y}px) scale(${k * face}, ${k}) rotate(${r}deg)`;
    d.animate([
      { transform: move(0, 0, 0, 0.1), easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: move(side * far * 0.55, -up, -18, 1), easing: "cubic-bezier(.6,0,.9,.5)" },
      { transform: move(side * far * 1.3, innerHeight * 0.7, 50, 1) },
    ], { duration: 1900 + i * 90, delay: i * 70, fill: "both" }).onfinish = () => d.remove();
  });
}

export type LeapAction = { label: string; run: () => void };

/** Shows the card and resolves nothing: the buttons decide what happens next. */
export function leapCard(letter: Letter, to: string, at: { x: number; y: number }, next: LeapAction | null, done: () => void) {
  const dialog = make("dialog", "leap");
  dialog.setAttribute("aria-label", `A letter for ${to}`);
  const words = make("p", letter.message.length < 180 ? "words big" : "words", letter.message), greeting = make("h2", "", `Dear ${to},`);
  greeting.tabIndex = -1;
  const page = make("article", "page", letterPage(letter, greeting, words, make("p", "from", letter.from ? `From ${letter.from}` : "From someone who's keeping it a secret")));
  page.inert = true;
  const front = art("face front", designOf(letter.stationery).cover());
  front.append(make("span", "for", `For ${to}`));
  const back = art("face back", designOf(letter.stationery).inside());
  back.append(make("span", "merry", "Merry", make("br", ""), "Christmas"));
  const lid = make("button", `cover s-${letter.stationery}`, front, back);
  lid.type = "button";
  lid.setAttribute("aria-label", "Open the card");
  const book = make("div", "book", page, lid), flyer = make("div", "flyer", book);
  const hint = make("p", "hint", "Tap the card to open it"), actions = make("div", "actions");
  actions.hidden = true;
  dialog.append(flyer, hint, actions);
  document.body.append(dialog);
  dialog.showModal();
  lid.focus({ preventScroll: true });
  leapers(letter.stationery, at, dialog);

  const box = book.getBoundingClientRect(), dx = at.x - (box.left + box.width / 2), dy = at.y - (box.top + box.height / 2);
  if (!calm.matches) flyer.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(.05) rotate(-40deg)`, easing: "cubic-bezier(.2,.8,.4,1)" },
    { transform: `translate(${dx * 0.4}px, ${-innerHeight * 0.24}px) scale(.8) rotate(200deg) rotateX(40deg)`, offset: 0.45, easing: "cubic-bezier(.5,0,.8,.6)" },
    { transform: "translate(0, 14px) scale(1.09, .92) rotate(364deg)", offset: 0.76, easing: "ease-out" },
    { transform: "translate(0, -10px) scale(.97, 1.04) rotate(357deg)", offset: 0.88 },
    { transform: "translate(0, 0) scale(1) rotate(360deg)" },
  ], { duration: 1450 }).onfinish = () => { const r = book.getBoundingClientRect(); sprinkle(r.left + r.width / 2, r.top + r.height / 2, 14, r.width); };

  const leave = (then: () => void) => {
    const end = () => { dialog.close(); dialog.remove(); then(); };
    if (calm.matches) return end();
    actions.hidden = true;
    flyer.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(.04) rotate(-160deg)` }], { duration: 480, easing: "cubic-bezier(.6,0,.9,.4)", fill: "forwards" }).onfinish = end;
  };
  const button = (cls: string, label: string, run: () => void) => { const b = make("button", cls, label); b.type = "button"; b.onclick = () => leave(run); return b; };
  if (next) actions.append(button("main", next.label, next.run));
  actions.append(button(next ? "plain" : "main", "Back to my tree", done));

  lid.onclick = () => {
    book.classList.add("open");
    hint.remove();
    lid.disabled = true;
    page.inert = false;
    actions.hidden = false;
    greeting.focus({ preventScroll: true });
  };
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); leave(done); });
}
