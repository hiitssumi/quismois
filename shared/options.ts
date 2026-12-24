// Every choice people can make. The page draws its pickers from these lists and
// the server rejects anything that isn't in them.

export type Option = { id: string; name: string; hex?: string };

export const TREE = {
  shape: [
    { id: "feather", name: "Feathery" },
    { id: "tiered", name: "Frilly" },
    { id: "puffy", name: "Puffy" },
    { id: "swirl", name: "Swirl" },
  ],
  color: [
    { id: "moss", name: "Evergreen", hex: "#2f8a4c" },
    { id: "blue", name: "Midnight", hex: "#2f66d6" },
    { id: "teal", name: "Teal", hex: "#1a8f94" },
    { id: "magenta", name: "Magenta", hex: "#e0357f" },
    { id: "lilac", name: "Lilac", hex: "#b79be8" },
    { id: "tangerine", name: "Tangerine", hex: "#f2632f" },
    { id: "snow", name: "Snow", hex: "#fbeedd" },
  ],
  lights: [
    { id: "rainbow", name: "Rainbow" },
    { id: "candle", name: "Candlelight" },
    { id: "candy", name: "Candy" },
    { id: "ice", name: "Ice" },
  ],
  ornament: [
    { id: "keepsakes", name: "Keepsakes" },
    { id: "baubles", name: "Baubles" },
    { id: "canes", name: "Candy canes" },
    { id: "bows", name: "Bows" },
    { id: "hearts", name: "Hearts" },
  ],
  topper: [
    { id: "star", name: "Star" },
    { id: "heart", name: "Heart" },
    { id: "moon", name: "Moon" },
    { id: "bow", name: "Bow" },
  ],
} as const satisfies Record<string, readonly Option[]>;

export const GIFT = {
  shape: [
    { id: "cube", name: "Cube" },
    { id: "tall", name: "Tall" },
    { id: "flat", name: "Flat" },
    { id: "round", name: "Round" },
  ],
  pattern: [
    { id: "plain", name: "Plain" },
    { id: "foil", name: "Foil" },
    { id: "dots", name: "Dots" },
    { id: "stripes", name: "Stripes" },
    { id: "tartan", name: "Tartan" },
    { id: "gingham", name: "Gingham" },
    { id: "flakes", name: "Snowflakes" },
    { id: "stars", name: "Stars" },
    { id: "hearts", name: "Hearts" },
    { id: "eyes", name: "Watchful eyes" },
  ],
  paper: [
    { id: "holly", name: "Holly red", hex: "#d91f3e" },
    { id: "tangerine", name: "Tangerine", hex: "#f2632f" },
    { id: "butter", name: "Butter", hex: "#f7d04c" },
    { id: "fir", name: "Forest", hex: "#2f6b45" },
    { id: "mint", name: "Mint", hex: "#9be0ba" },
    { id: "sky", name: "Sky", hex: "#5aa9ee" },
    { id: "navy", name: "Violet ink", hex: "#33328f" },
    { id: "lilac", name: "Lilac", hex: "#b79be8" },
    { id: "rose", name: "Rose", hex: "#ff8fc0" },
    { id: "plum", name: "Plum", hex: "#7a2263" },
    { id: "cream", name: "Cream", hex: "#fff1d4" },
    { id: "kraft", name: "Olive", hex: "#a9a012" },
  ],
  ribbon: [
    { id: "gold", name: "Gold", hex: "#e2ae45" },
    { id: "silver", name: "Silver", hex: "#cdd6e2" },
    { id: "ivory", name: "Ivory", hex: "#fff6e6" },
    { id: "red", name: "Red", hex: "#c4202f" },
    { id: "pink", name: "Pink", hex: "#f7a6c0" },
    { id: "green", name: "Green", hex: "#2c7a55" },
    { id: "blue", name: "Midnight", hex: "#3f63c9" },
  ],
  topping: [
    { id: "bow", name: "Bow" },
    { id: "pompom", name: "Pompom" },
    { id: "bell", name: "Bell" },
    { id: "holly", name: "Holly" },
  ],
} as const satisfies Record<string, readonly Option[]>;

export const LETTER = {
  stationery: [
    { id: "stampede", name: "The great chase" },
    { id: "garden", name: "Winter garden" },
    { id: "court", name: "Cat court" },
    { id: "night", name: "Night bloom" },
    { id: "dungeon", name: "Dungeon door" },
  ],
  hand: [
    { id: "wobbly", name: "Wobbly" },
    { id: "charmed", name: "Charmed" },
    { id: "curly", name: "Curly" },
    { id: "olde", name: "Olde" },
  ],
} as const satisfies Record<string, readonly Option[]>;

type Pick<T extends Record<string, readonly Option[]>> = { -readonly [K in keyof T]: T[K][number]["id"] };
export type TreeStyle = Pick<typeof TREE>;
export type GiftLook = Pick<typeof GIFT>;
export type LetterStyle = Pick<typeof LETTER>;
export type Letter = LetterStyle & { from: string; message: string };

export const FULL_CIRCLE = 12;
/** Gifts per ring, from the snow up: a circle, a wider one, then rings that climb to a peak around the tree. */
export const RINGS = [FULL_CIRCLE, 24, 21, 18, 15, 12, 10, 8];
export const MAX_GIFTS = RINGS.reduce((a, b) => a + b);
export const MAX_NAME = 24;
export const MAX_FROM = 40;
export const MAX_MESSAGE = 1200;

export type PublicGift = { look: GiftLook; opened: boolean };
export type TreeView = {
  name: string;
  style: TreeStyle;
  createdAt: number;
  /** When its link picture was painted, once it has one. */
  card?: number;
  unlockAt: number;
  now: number;
  owner: boolean;
  gifts: PublicGift[];
};

/** Returns only the known keys, or null if any choice isn't one we offer. */
export function choose<T extends Record<string, readonly Option[]>>(set: T, input: unknown): Pick<T> | null {
  if (!input || typeof input !== "object") return null;
  const out: Record<string, string> = {};
  for (const key of Object.keys(set)) {
    const value = (input as Record<string, unknown>)[key];
    if (!set[key].some((o) => o.id === value)) return null;
    out[key] = value as string;
  }
  return out as Pick<T>;
}

export function hexOf(list: readonly Option[], id: string) {
  return list.find((o) => o.id === id)?.hex ?? "#ffffff";
}
