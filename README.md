# Quismois

Plant a Christmas tree in a snow globe, send the link to your friends, and open the letters they leave when the 25th begins.

![A lit Christmas tree in a snow globe with a full circle of gifts](public/share.jpg)

- **Your tree.** Pick a shape, colour, lights, ornaments and topper.
- **Their gifts.** Friends choose a box, paper, ribbon and topping, then write a letter on stationery in the handwriting they like.
- **The circle.** Every gift wakes up a twelfth of the lights. Twelve gifts light the whole tree. A tree holds up to 60.
- **Midnight.** At 00:00 on 25 December, in the tree owner's time zone, every tree lights up and its owner can open the gifts.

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

The deploy prints the public address. There is no database to set up: each tree keeps its gifts in its own Durable Object.

## Owner keys

There are no accounts. Planting a tree saves a private key in that browser, and only that key opens the gifts. "Copy private link" lets the owner use another device. A lost key can't be recovered.
