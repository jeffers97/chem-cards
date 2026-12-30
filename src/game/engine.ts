import { COMPOUNDS, ELEMENTS, HELPERS, RECIPES, isOxide, type Family, type GameMode, type Recipe } from "./data";

export interface Card { id: string; kind: "element" | "compound"; key: string; level: number }

export const BENCH_SIZE = 7;
export const MAX_PLAY = 5;
export const FINAL_ROUND = 8;
export const PERFECT_BONUS = 2;

export const cardFamily = (c: Card): Family => (c.kind === "element" ? ELEMENTS[c.key].family : "organic");
export const cardEnergy = (c: Card) => (c.kind === "element" ? ELEMENTS[c.key].energy : COMPOUNDS[c.key].energy) + 2 * (c.level - 1);
export const cardName = (c: Card) => (c.kind === "element" ? ELEMENTS[c.key].name : COMPOUNDS[c.key].name);

const massOf = (atoms: Record<string, number>) => Object.entries(atoms).reduce((m, [s, n]) => m + ELEMENTS[s].mass * n, 0);
const cardMass = (c: Card) => (c.kind === "element" ? ELEMENTS[c.key].mass : massOf(COMPOUNDS[c.key].atoms));

export interface Product { name: string; formula: string; fact: string; mass: number; bond: "ionic" | "covalent"; cards: string[] }

export interface Score {
  products: Product[];
  /** A same-family group, scored only when no molecule beats it. */
  set: Family | null;
  leftover: string[];
  /** Mass of products divided by mass of everything used, as chemists define atom economy. */
  economy: number;
  perfect: boolean;
  energy: number;
  mult: number;
  total: number;
  helpers: string[];
}

/** Every way to split the atoms into molecules without using an atom twice. */
function splits(count: Record<string, number>, from = 0): Recipe[][] {
  const out: Recipe[][] = [[]];
  for (let i = from; i < RECIPES.length; i++) {
    const r = RECIPES[i];
    if (!Object.entries(r.atoms).every(([s, n]) => (count[s] ?? 0) >= n)) continue;
    const rest = { ...count };
    for (const [s, n] of Object.entries(r.atoms)) rest[s] -= n;
    for (const more of splits(rest, i)) out.push([r, ...more]);
  }
  return out;
}

function applyHelpers(owned: string[], products: Product[], used: Card[], perfect: boolean, energy: number, mult: number) {
  const els = used.filter((c) => c.kind === "element").map((c) => ELEMENTS[c.key]);
  const symbols = new Set(used.flatMap((c) => (c.kind === "element" ? [c.key] : Object.keys(COMPOUNDS[c.key].atoms))));
  const families = new Set(used.map(cardFamily));
  const metals = els.filter((e) => e.family === "metal").length;
  const light = els.filter((e) => e.number <= 10).length;
  const ionic = products.filter((p) => p.bond === "ionic").length;
  const mass = products.reduce((m, p) => m + p.mass, 0);
  const n = products.length;
  // Additions first, then multipliers, so the order you collected them in never matters.
  const add: Record<string, number> = {
    marie_curiosity: n && symbols.has("O") ? 15 : 0,
    isaac_neurose: n ? 3 * light : 0,
    sem: 4 * families.size,
    centrifuge: 10 * ionic,
    mass_spec: Math.floor(mass / 5),
    erlenmeyer: 6 * n,
  };
  const times: Record<string, number> = {
    marie_radiant: 1.3 ** metals,
    dmitri_bunsen: n >= 2 ? 1.4 : 1,
    eds: symbols.size >= 3 ? 1.3 : 1,
    fume_hood: families.has("halogen") ? 1.25 : 1,
    bunsen: 1.15,
    thermo_stirrer: perfect ? 1.3 : 1,
  };
  const helped: string[] = [];
  for (const { id } of HELPERS) {
    if (!owned.includes(id)) continue;
    if (add[id]) { energy += add[id]; helped.push(id); }
    if (times[id] && times[id] !== 1) { mult *= times[id]; helped.push(id); }
  }
  return { energy, mult, helped };
}

const NOTHING = (cards: Card[]): Score => ({
  products: [], set: null, leftover: cards.map((c) => c.id), economy: 0, perfect: false, energy: 0, mult: 1, total: 0, helpers: [],
});

/** Scores a play the best way the chosen cards allow. */
export function score(cards: Card[], owned: string[] = [], mode: GameMode = "standard"): Score {
  let best = NOTHING(cards);
  if (!cards.length) return best;
  const elements = cards.filter((c) => c.kind === "element");
  const ready = cards.filter((c) => c.kind === "compound");
  const totalMass = cards.reduce((m, c) => m + cardMass(c), 0);
  const count: Record<string, number> = {};
  for (const c of elements) count[c.key] = (count[c.key] ?? 0) + 1;

  for (const recipes of splits(count)) {
    if (!recipes.length && !ready.length) continue;
    // Upgraded cards are used first.
    const pool = [...elements].sort((a, b) => b.level - a.level);
    const used: Card[] = [...ready];
    let energy = 0, mult = 1;
    const products: Product[] = ready.map((c) => {
      const k = COMPOUNDS[c.key];
      energy += 8;
      mult += 2;
      return { name: k.name, formula: k.formula, fact: k.fact, mass: massOf(k.atoms), bond: "covalent", cards: [c.id] };
    });
    for (const r of recipes) {
      const mine: Card[] = [];
      for (const [s, n] of Object.entries(r.atoms)) for (let i = 0; i < n; i++) mine.push(pool.splice(pool.findIndex((c) => c.key === s), 1)[0]);
      used.push(...mine);
      energy += r.energy * (mode === "redox_challenge" && isOxide(r) ? 2 : 1);
      mult += r.mult;
      products.push({ name: r.name, formula: r.formula, fact: r.fact, mass: massOf(r.atoms), bond: r.bond, cards: mine.map((c) => c.id) });
    }
    energy += used.reduce((e, c) => e + cardEnergy(c), 0);
    const perfect = pool.length === 0;
    const economy = perfect ? 1 : products.reduce((m, p) => m + p.mass, 0) / totalMass;
    const h = applyHelpers(owned, products, used, perfect, energy, mult);
    const total = Math.floor(h.energy * h.mult * economy * (perfect ? PERFECT_BONUS : 1));
    if (total > best.total) best = { products, set: null, leftover: pool.map((c) => c.id), economy, perfect, energy: h.energy, mult: h.mult, total, helpers: h.helped };
  }

  const family = cardFamily(cards[0]);
  if (cards.length >= 2 && elements.length === cards.length && family !== "nonmetal" && cards.every((c) => cardFamily(c) === family)) {
    const h = applyHelpers(owned, [], cards, false, cards.reduce((e, c) => e + cardEnergy(c), 0) + 3 * cards.length, 1 + 0.45 * cards.length);
    const total = Math.floor(h.energy * h.mult);
    if (total > best.total) best = { products: [], set: family, leftover: [], economy: 1, perfect: false, energy: h.energy, mult: h.mult, total, helpers: h.helped };
  }
  return best;
}

export const canReact = (cards: Card[]) => {
  const count: Record<string, number> = {};
  for (const c of cards) if (c.kind === "element") count[c.key] = (count[c.key] ?? 0) + 1;
  return cards.some((c) => c.kind === "compound") || RECIPES.some((r) => Object.entries(r.atoms).every(([s, n]) => (count[s] ?? 0) >= n));
};

/** Recipes that can be made right now from these cards. */
export const possible = (cards: Card[]) => RECIPES.filter((r) => Object.entries(r.atoms).every(([s, n]) => cards.filter((c) => c.key === s).length >= n));

export function shuffle<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Piles { bench: Card[]; stock: Card[]; used: Card[] }

/** Refills the bench, recycling used cards when the stock runs out. Avoids a bench where nothing can react. */
export function refill({ bench, stock, used }: Piles, rnd: () => number): Piles {
  const need = BENCH_SIZE - bench.length;
  if (need <= 0) return { bench, stock, used };
  if (stock.length < need) {
    stock = [...stock, ...shuffle(used, rnd)];
    used = [];
  }
  let draw = stock.slice(0, need);
  for (let i = 0; i < 30 && !canReact([...bench, ...draw]); i++) {
    stock = shuffle(stock, rnd);
    draw = stock.slice(0, need);
  }
  return { bench: [...bench, ...draw], stock: stock.slice(need), used };
}

const DECKS: Record<GameMode, Record<string, number>> = {
  standard: { H: 7, O: 4, C: 2, N: 2, Na: 2, Cl: 3 },
  endless: { H: 7, O: 4, C: 2, N: 2, Na: 2, Cl: 3 },
  redox_challenge: { Fe: 4, Cu: 3, Zn: 2, O: 7, S: 2, C: 2 },
};

export const startingDeck = (mode: GameMode): Card[] =>
  Object.entries(DECKS[mode]).flatMap(([key, n]) => Array.from({ length: n }, (_, i): Card => ({ id: `${key}-${i}`, kind: "element", key, level: 1 })));

const TARGETS: Record<GameMode, number[]> = {
  standard: [160, 320, 560, 900, 1400, 2100, 3000, 4200],
  endless: [160, 320, 560, 900, 1400, 2100, 3000, 4200],
  redox_challenge: [300, 650, 1300, 2400, 4000, 6000, 8500, 11500],
};

export const targetFor = (round: number, mode: GameMode) => {
  const t = TARGETS[mode];
  return round <= t.length ? t[round - 1] : Math.floor(t[t.length - 1] * 1.25 ** (round - t.length));
};

export const PLAYS = 4;
export const DISPOSALS = 3;

export type Offer =
  | { type: "card"; key: string; kind: Card["kind"] }
  | { type: "upgrade"; key: string }
  | { type: "helper"; id: string };

const NEW_ELEMENTS: Record<GameMode, string[][]> = {
  standard: [["H", "O", "C", "N", "Na", "Cl"], ["S", "K", "Li", "F", "Br", "P"], ["Fe", "Cu", "Zn", "I", "Rb", "He", "Ne", "Ar"]],
  endless: [["H", "O", "C", "N", "Na", "Cl"], ["S", "K", "Li", "F", "Br", "P"], ["Fe", "Cu", "Zn", "I", "Rb", "He", "Ne", "Ar"]],
  redox_challenge: [["Fe", "Cu", "Zn", "O", "S", "C"], ["Cl", "H", "Na", "K"], ["Li", "F", "N"]],
};

export const MAX_HELPERS = 5;

/** Three choices after a cleared round: a card or upgrade, and up to two helpers. */
export function offers(deck: Card[], round: number, owned: string[], mode: GameMode, rnd: () => number): Offer[] {
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const out: Offer[] = [];
  const elements = NEW_ELEMENTS[mode].slice(0, round <= 2 ? 1 : round <= 4 ? 2 : 3).flat();
  if (rnd() < 0.5) out.push({ type: "upgrade", key: pick([...new Set(deck.filter((c) => c.kind === "element").map((c) => c.key))]) });
  else out.push({ type: "card", kind: "element", key: pick(elements) });
  for (const kind of ["scientist", "equipment"] as const) {
    const free = HELPERS.filter((h) => h.kind === kind && !owned.includes(h.id));
    const full = owned.filter((id) => HELPERS.find((h) => h.id === id)!.kind === kind).length >= MAX_HELPERS;
    const compound = kind === "equipment" && mode !== "redox_challenge" && rnd() < 0.35;
    if (free.length && !full && !compound) out.push({ type: "helper", id: pick(free).id });
    else if (mode === "redox_challenge") out.push({ type: "card", kind: "element", key: pick(elements) });
    else out.push({ type: "card", kind: "compound", key: pick(Object.keys(COMPOUNDS)) });
  }
  return out;
}

export function takeOffer(deck: Card[], owned: string[], offer: Offer, tag: string): { deck: Card[]; owned: string[] } {
  if (offer.type === "helper") return { deck, owned: [...owned, offer.id] };
  if (offer.type === "upgrade") return { deck: deck.map((c) => (c.key === offer.key ? { ...c, level: c.level + 1 } : c)), owned };
  const level = Math.max(1, ...deck.filter((c) => c.key === offer.key).map((c) => c.level));
  const copies = offer.kind === "element" ? 2 : 1;
  return { deck: [...deck, ...Array.from({ length: copies }, (_, i): Card => ({ id: `${offer.key}-${tag}-${i}`, kind: offer.kind, key: offer.key, level }))], owned };
}
