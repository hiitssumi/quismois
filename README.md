# Quismois

Plant a Christmas tree in a snow globe, send the link to your friends, and open the letters they leave when the 25th begins.

![A watercolour evergreen with twelve lit candles in a snow globe, in a painted forest at night with Santa flying past](public/share.jpg)

- **Your tree.** Pick a shape, colour, lights, ornaments and topper.
- **Their gifts.** Friends choose a box, paper, ribbon and topping, then write a letter and choose its colours and lettering.
- **The circle.** Every gift lights a candle. Twelve gifts light the whole tree. After that, gifts climb ring by ring until they reach a peak around the tree. That takes 120, and then the tree is full.
- **Midnight.** At 00:00 on 25 December, in the tree owner's time zone, every tree lights up and its owner can open the gifts.
- **The card.** Each letter leaps out of its box as one of five illustrated cards. Tap it to open it.
- **The world.** The sky, village and panels take their colours from the tree you choose. Tap the snow to call the wolves, a wolf to make the pack howl, the sky for shooting stars, the cottages, Santa, the bells and the cat.

Letters stay on the server until then. Nobody can read one early, the owner included.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

To try midnight without waiting, create a file called `.dev.vars` containing `UNLOCK_IN_SECONDS=60` and restart. New trees will open a minute after planting.

`npm run check` runs the type checks and tests.

## Put it online

It runs on Cloudflare Workers and needs a Cloudflare account.

```bash
npx wrangler login
npm run deploy
```

The site is also on Vercel at https://quismois.vercel.app, which rebuilds the pages on every push. `vercel.json` passes everything
Vercel has no file for (saving trees, gifts and letters, and `/t/…` links) on to the Worker, so run `npm run deploy` after changing `worker/` or `shared/`.

The deploy prints the public address. There is no database to set up: each tree keeps its gifts in its own Durable Object.

## Owner keys

There are no accounts. Planting a tree saves a private key in that browser, and only that key opens the gifts. "Copy private link" lets the owner use another device. A lost key can't be recovered.

## Link pictures

The site's own picture is `public/share.jpg`. Each tree gets a personal one (`src/postcard.ts`), painted in the owner's browser the first time they are on their tree
and stored with it. `/t/…` pages point chat apps at it, and fall back to the site's picture until it exists.
