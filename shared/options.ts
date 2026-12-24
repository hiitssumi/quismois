// Every choice people can make. The page draws its pickers from these lists and
// the server rejects anything that isn't in them.

export type Option = { id: string; name: string; hex?: string };

export const TREE = {
  shape: [
    { id: "tiered", name: "Tiered" },
    { id: "puffy", name: "Puffy" },
    { id: "swirl", name: "Swirl" },
  ],
  color: [
    { id: "pine", name: "Pine", hex: "#1f6b4a" },
    { id: "mint", name: "Mint", hex: "#7cc4a4" },
    { id: "snow", name: "Snow", hex: "#e8eef6" },
    { id: "blush", name: "Blush", hex: "#ec9bb0" },
    { id: "berry", name: "Berry", hex: "#8e2f5c" },
    { id: "midnight", name: "Midnight", hex: "#2f4a94" },
  ],
  lights: [
    { id: "rainbow", name: "Rainbow" },
    { id: "candle", name: "Candlelight" },
    { id: "candy", name: "Candy" },
    { id: "ice", name: "Ice" },
  ],
  ornament: [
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
  ],
  paper: [
    { id: "holly", name: "Holly red", hex: "#c9283a" },
    { id: "tangerine", name: "Tangerine", hex: "#ea7a3b" },
    { id: "butter", name: "Butter", hex: "#f3cf73" },
    { id: "fir", name: "Fir", hex: "#1f6148" },
    { id: "mint", name: "Mint", hex: "#93d1b5" },
    { id: "sky", name: "Sky", hex: "#7db7e8" },
    { id: "navy", name: "Navy", hex: "#2b3f86" },
    { id: "lilac", name: "Lilac", hex: "#b59be0" },
    { id: "rose", name: "Rose", hex: "#f09bb5" },
    { id: "plum", name: "Plum", hex: "#74305f" },
    { id: "cream", name: "Cream", hex: "#f6ecd9" },
    { id: "kraft", name: "Kraft", hex: "#b98a5c" },
  ],
  ribbon: [
    { id: "gold", name: "Gold", hex: "#e2ae45" },
    { id: "silver", name: "Silver", hex: "#cdd6e2" },
    { id: "ivory", name: "Ivory", hex: "#fff6e6" },
    { id: "red", name: "Red", hex: "#c4202f" },
    { id: "pink", name: "Pink", hex: "#f7a6c0" },
    { id: "green", name: "Green", hex: "#2c7a55" },
    { id: "blue", name: "Blue", hex: "#3f63c9" },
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
    { id: "cream", name: "Cream", hex: "#fdf4e1" },
    { id: "rose", name: "Rose", hex: "#fbdde4" },
    { id: "frost", name: "Frost", hex: "#dcebfb" },
    { id: "mint", name: "Mint", hex: "#d8f0e2" },
  ],
  hand: [
    { id: "caveat", name: "Quick" },
    { id: "shadows", name: "Neat" },
    { id: "apple", name: "Fancy" },
    { id: "elite", name: "Typed" },
  ],
} as const satisfies Record<string, readonly Option[]>;

type Pick<T extends Record<string, readonly Option[]>> = { -readonly [K in keyof T]: T[K][number]["id"] };
export type TreeStyle = Pick<typeof TREE>;
export type GiftLook = Pick<typeof GIFT>;
export type LetterStyle = Pick<typeof LETTER>;
export type Letter = LetterStyle & { from: string; message: string };

export const FULL_CIRCLE = 12;
export const MAX_GIFTS = 60;
export const MAX_NAME = 24;
export const MAX_FROM = 40;
export const MAX_MESSAGE = 1200;

export type PublicGift = { look: GiftLook; opened: boolean };
export type TreeView = {
  name: string;
  style: TreeStyle;
  createdAt: number;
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
