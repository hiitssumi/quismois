import { DurableObject } from "cloudflare:workers";
import { christmasMidnight } from "../shared/midnight.ts";
import {
  choose, GIFT, LETTER, MAX_FROM, MAX_GIFTS, MAX_MESSAGE, MAX_NAME, TREE,
  type GiftLook, type Letter, type TreeStyle, type TreeView,
} from "../shared/options.ts";

interface Env {
  ASSETS: Fetcher;
  TREES: DurableObjectNamespace<Tree>;
  WRITE_LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** Local testing only: open new trees this many seconds after planting. */
  UNLOCK_IN_SECONDS?: string;
}

type Meta = { name: string; style: TreeStyle; createdAt: number; unlockAt: number; keyHash: string };
type Gift = { look: GiftLook; letter: Letter; opened: boolean };

const giftKey = (i: number) => `gift:${String(i).padStart(3, "0")}`;

/** One instance per tree, so gifts arriving at the same moment can't collide. */
export class Tree extends DurableObject<Env> {
  async plant(meta: Meta) {
    if (await this.ctx.storage.get("meta")) return false;
    await this.ctx.storage.put("meta", meta);
    return true;
  }

  async view(keyHash: string | null): Promise<TreeView | null> {
    const meta = await this.ctx.storage.get<Meta>("meta");
    if (!meta) return null;
    const gifts = await this.ctx.storage.list<Gift>({ prefix: "gift:" });
    return {
      card: await this.ctx.storage.get<number>("card"),
      name: meta.name, style: meta.style, createdAt: meta.createdAt, unlockAt: meta.unlockAt,
      now: Date.now(), owner: keyHash === meta.keyHash,
      gifts: [...gifts.values()].map(({ look, opened }) => ({ look, opened })),
    };
  }

  async addGift(look: GiftLook, letter: Letter): Promise<number | "missing" | "full"> {
    if (!(await this.ctx.storage.get("meta"))) return "missing";
    const count = (await this.ctx.storage.list({ prefix: "gift:" })).size;
    if (count >= MAX_GIFTS) return "full";
    await this.ctx.storage.put(giftKey(count), { look, letter, opened: false } satisfies Gift);
    return count;
  }

  /** The picture the tree's link shows. Only the owner can hang one. */
  async hang(picture: ArrayBuffer, keyHash: string | null): Promise<number | "missing" | "not-owner"> {
    const meta = await this.ctx.storage.get<Meta>("meta");
    if (!meta) return "missing";
    if (keyHash !== meta.keyHash) return "not-owner";
    const at = Date.now();
    await this.ctx.storage.put({ picture, card: at });
    return at;
  }

  async picture() { return (await this.ctx.storage.get<ArrayBuffer>("picture")) ?? null; }

  /** The only way a letter ever leaves the server. */
  async openGift(index: number, keyHash: string | null): Promise<Letter | "missing" | "not-owner" | "too-early"> {
    const meta = await this.ctx.storage.get<Meta>("meta");
    if (!meta) return "missing";
    if (keyHash !== meta.keyHash) return "not-owner";
    if (Date.now() < meta.unlockAt) return "too-early";
    const gift = await this.ctx.storage.get<Gift>(giftKey(index));
    if (!gift) return "missing";
    if (!gift.opened) await this.ctx.storage.put(giftKey(index), { ...gift, opened: true });
    return gift.letter;
  }
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });
const fail = (status: number, error: string) => json({ error }, status);

function randomId(length: number) {
  const alphabet = "23456789abcdefghjkmnpqrstuvwxyz_"; // 32 characters, so % is unbiased
  return [...crypto.getRandomValues(new Uint8Array(length))].map((b) => alphabet[b % 32]).join("");
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim().slice(0, max) : "";

const MAX_PICTURE = 300_000;

/** A tree's link picture: anyone may look at it, only the owner's browser may send it. */
async function picture(request: Request, env: Env, slug: string): Promise<Response> {
  const tree = env.TREES.getByName(slug);
  if (request.method === "GET" || request.method === "HEAD") {
    const data = await tree.picture();
    return data
      ? new Response(data, { headers: { "content-type": "image/jpeg", "content-length": String(data.byteLength), "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } })
      : fail(404, "This tree has no picture yet.");
  }
  if (request.method !== "POST") return fail(405, "That isn't possible here.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PICTURE) return fail(413, "That picture is too big.");
  if (!(await env.WRITE_LIMIT.limit({ key: visitor(request) })).success) return fail(429, "That's a lot at once. Wait a minute, then try again.");
  const auth = request.headers.get("authorization")?.replace(/^Bearer /, ""), data = await request.arrayBuffer();
  const [a, b, c] = new Uint8Array(data);
  if (data.byteLength > MAX_PICTURE || a !== 0xff || b !== 0xd8 || c !== 0xff) return fail(400, "That isn't a picture this site can use.");
  const card = await tree.hang(data, auth ? await sha256(auth) : null);
  if (card === "missing") return fail(404, "There's no tree at this link.");
  if (card === "not-owner") return fail(403, "Only the tree's owner can change its picture.");
  return json({ card }, 201);
}

// Visitors who come through the Vercel address share Vercel's own address, so go by the one Vercel passes on.
const visitor = (request: Request) =>
  request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || request.headers.get("cf-connecting-ip") || "local";

async function api(request: Request, env: Env, path: string): Promise<Response> {
  const framed = path.match(/^\/api\/trees\/([a-z0-9_]{8})\/card\.jpg$/)?.[1];
  if (framed) return picture(request, env, framed);
  const treeMatch = path.match(/^\/api\/trees\/([a-z0-9_]{8})(?:\/(gifts)(?:\/(\d{1,3})\/open)?)?$/);
  const auth = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const keyHash = auth ? await sha256(auth) : null;
  let body: Record<string, unknown> = {};

  if (request.method === "POST") {
    if (Number(request.headers.get("content-length") ?? 0) > 20_000) return fail(413, "That letter is too long to send.");
    const opening = Boolean(treeMatch?.[3]);
    if (!opening) {
      if (!(await env.WRITE_LIMIT.limit({ key: visitor(request) })).success) return fail(429, "That's a lot at once. Wait a minute, then try again.");
      const parsed = await request.json().catch(() => null);
      if (!parsed || typeof parsed !== "object") return fail(400, "That request couldn't be read.");
      body = parsed as Record<string, unknown>;
    }
  }

  if (request.method === "POST" && path === "/api/trees") {
    const name = clean(body.name, MAX_NAME).replace(/\s+/g, " ");
    const style = choose(TREE, body.style);
    if (!name) return fail(400, "Add your name first.");
    if (!style) return fail(400, "One of those decorations isn't available. Reload and try again.");
    const now = Date.now();
    let unlockAt: number;
    try {
      unlockAt = env.UNLOCK_IN_SECONDS
        ? now + Number(env.UNLOCK_IN_SECONDS) * 1000
        : christmasMidnight(now, typeof body.tz === "string" ? body.tz : "UTC");
    } catch {
      unlockAt = christmasMidnight(now, "UTC");
    }
    const key = randomId(32);
    const meta = { name, style, createdAt: now, unlockAt, keyHash: await sha256(key) };
    for (let i = 0; i < 3; i++) {
      const slug = randomId(8);
      if (await env.TREES.getByName(slug).plant(meta)) return json({ slug, key }, 201);
    }
    return fail(500, "The tree couldn't be planted. Try again.");
  }

  if (!treeMatch) return fail(404, "Nothing here.");
  const tree = env.TREES.getByName(treeMatch[1]);
  const [, , gifts, index] = treeMatch;

  if (request.method === "GET" && !gifts) {
    const view = await tree.view(keyHash);
    return view ? json(view) : fail(404, "There's no tree at this link.");
  }

  if (request.method === "POST" && gifts && index === undefined) {
    const look = choose(GIFT, body.look);
    const style = choose(LETTER, body.letter);
    const letter = body.letter as Record<string, unknown> | undefined;
    const message = clean(letter?.message, MAX_MESSAGE);
    if (!look || !style) return fail(400, "One of those choices isn't available. Reload and try again.");
    if (!message) return fail(400, "Write something in your letter first.");
    const result = await tree.addGift(look, { ...style, message, from: clean(letter?.from, MAX_FROM) });
    if (result === "missing") return fail(404, "There's no tree at this link.");
    if (result === "full") return fail(409, `This tree already has ${MAX_GIFTS} gifts, and no more fit.`);
    return json({ index: result }, 201);
  }

  if (request.method === "POST" && index !== undefined) {
    const letter = await tree.openGift(Number(index), keyHash);
    if (letter === "missing") return fail(404, "That gift isn't here.");
    if (letter === "not-owner") return fail(403, "Only the tree's owner can open gifts.");
    if (letter === "too-early") return fail(403, "Gifts stay shut until midnight on the 25th.");
    return json(letter);
  }

  return fail(405, "That isn't possible here.");
}

/** Puts the owner's name in the link preview people see in chat apps. */
async function page(request: Request, env: Env, url: URL) {
  const slug = url.pathname.match(/^\/t\/([a-z0-9_]{8})\/?$/)?.[1];
  const view = slug ? await env.TREES.getByName(slug).view(null) : null;
  if (!view) return env.ASSETS.fetch(new Request(new URL("/", url), { headers: request.headers }));
  // Always the whole page: "unchanged since last time" would leave an app showing an old preview.
  const html = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!html.ok) return html;
  // Chat apps need the full public address, and requests that come through Vercel arrive under the Worker's own.
  const site = url.hostname.endsWith(".workers.dev") ? "https://quismois.vercel.app" : url.origin;
  const title = `${view.name}'s tree`, alt = `${view.name}'s Christmas tree in a snow globe`;
  const line = `Wrap a gift, tuck a letter inside, and leave it for ${view.name} to open at midnight on Christmas.`;
  const image = view.card ? `${site}/t/${slug}/${view.card}.jpg` : `${site}/trees/${view.style.shape}-${view.style.color}.jpg`;
  const set = (value: string) => ({ element(e: Element) { e.setAttribute("content", value); } });
  const page = new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(title); } })
    .on('meta[property="og:title"], meta[name="twitter:title"]', set(title))
    .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set(line))
    .on('meta[property="og:image"], meta[property="og:image:secure_url"], meta[name="twitter:image"]', set(image))
    .on('meta[property="og:image:alt"], meta[name="twitter:image:alt"]', set(alt))
    .transform(html);
  const headers = new Headers(page.headers);
  headers.delete("etag");
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(page.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/assets/")) {
      // A file from an older version. Say so, rather than answering with the front page.
      const file = await env.ASSETS.fetch(request);
      return file.headers.get("content-type")?.startsWith("text/html") ? new Response("Gone", { status: 404, headers: { "cache-control": "no-store" } }) : file;
    }
    // A tree's picture under a plain address, which every app's preview reader accepts.
    const picture = url.pathname.match(/^\/t\/([a-z0-9_]{8})\/\d+\.jpg$/)?.[1];
    if (picture) return api(request, env, `/api/trees/${picture}/card.jpg`);
    return url.pathname.startsWith("/api/") ? api(request, env, url.pathname) : page(request, env, url);
  },
} satisfies ExportedHandler<Env>;
