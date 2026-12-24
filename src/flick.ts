// The animals are flick-books: eight drawings, one showing at a time. One ticker turns every page,
// and only when a page is due, so the browser never has to keep track of the drawings that are hidden.
const books = document.getElementsByClassName("flick");
type Book = { pages: Element[]; gait: number; shift: number; born: number; at: number };
const known = new WeakMap<Element, Book>();

function open(e: Element): Book {
  const css = getComputedStyle(e), started = e.closest<SVGElement>("[data-born]")?.dataset.born;
  const pages = [...e.children];
  return { pages, gait: parseFloat(css.getPropertyValue("--gait")) || 1.03, shift: parseFloat(css.getPropertyValue("--shift")) || 0, born: started ? Number(started) : performance.now(), at: 0 };
}

export function flick() {
  const now = performance.now();
  for (const e of books) {
    let b = known.get(e);
    if (!b) known.set(e, (b = open(e)));
    const u = ((now - b.born) / 1000 - b.shift) / b.gait, page = Math.floor((u - Math.floor(u)) * b.pages.length) % b.pages.length;
    if (page === b.at) continue;
    b.pages[b.at].classList.remove("on");
    b.pages[page].classList.add("on");
    b.at = page;
  }
}
