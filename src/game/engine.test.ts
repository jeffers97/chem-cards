import { describe, expect, it } from "vitest";
import { COMPOUNDS, ELEMENTS, RECIPES } from "./data";
import { BENCH_SIZE, canReact, MAX_PLAY, offers, refill, score, shuffle, startingDeck, takeOffer, targetFor, type Card } from "./engine";

let n = 0;
const el = (...keys: string[]): Card[] => keys.map((key) => ({ id: `${key}${n++}`, kind: "element", key, level: 1 }));
const made = (cards: Card[]) => score(cards).products.map((p) => p.name).sort();
const random = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32);

describe("chemistry", () => {
  /** Usual charges. Each ionic recipe must have a balanced set. */
  const CHARGE: Record<string, number[]> = { Li: [1], Na: [1], K: [1], Rb: [1], Cu: [1, 2], Zn: [2], Fe: [2, 3], O: [-2], S: [-2], F: [-1], Cl: [-1], Br: [-1], I: [-1], H: [1] };
  for (const r of RECIPES.filter((r) => r.bond === "ionic"))
    it(`${r.formula} has balanced charges`, () => {
      const parts = Object.entries(r.atoms);
      const sums = parts.reduce<number[]>((all, [s, k]) => all.flatMap((t) => CHARGE[s].map((q) => t + q * k)), [0]);
      expect(sums).toContain(0);
    });
  it("has no duplicate recipes and none too big to play", () => {
    const keys = RECIPES.map((r) => Object.entries(r.atoms).sort().join());
    expect(new Set(keys).size).toBe(keys.length);
    for (const r of RECIPES) expect(Object.values(r.atoms).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(MAX_PLAY);
  });
  it("every element can be used in something", () => {
    for (const [s, e] of Object.entries(ELEMENTS)) if (e.family !== "noble") expect(RECIPES.some((r) => s in r.atoms), s).toBe(true);
  });
  it("compound formulas match their atoms", () => {
    const plain = (f: string) => f.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    for (const c of Object.values(COMPOUNDS)) expect(plain(c.formula)).toBe(Object.entries(c.atoms).map(([s, k]) => s + (k > 1 ? k : "")).join(""));
  });
});

describe("scoring", () => {
  it("never uses one atom twice", () => {
    expect(made(el("Na", "H", "Cl"))).toHaveLength(1);
    expect(made(el("Na", "Cl", "H", "Cl"))).toEqual(["Hydrogen chloride", "Table salt"]);
  });
  it("makes several molecules from one play", () => {
    expect(made(el("H", "H", "O", "Na", "Cl"))).toHaveLength(2);
  });
  it("leftover atoms lower the score", () => {
    const water = score(el("H", "H", "O"));
    const extra = score(el("H", "H", "O", "Cl"));
    expect(water.perfect).toBe(true);
    expect(score(el("H", "H", "O", "Rb")).total).toBeLessThan(water.total);
    expect(extra.total).toBeGreaterThan(0);
  });
  it("works out atom economy by mass", () => {
    const s = score(el("H", "H", "O", "Ar"));
    expect(s.leftover).toHaveLength(1);
    expect(s.economy).toBeCloseTo(18.015 / (18.015 + 39.95), 3);
  });
  it("gives nothing when nothing reacts", () => {
    expect(score(el("H")).total).toBe(0);
    expect(score(el("Na", "Fe")).total).toBe(0);
    expect(score([]).total).toBe(0);
  });
  it("scores a same-family set", () => {
    expect(score(el("He", "Ne", "Ar")).set).toBe("noble");
    expect(score(el("H", "H", "H")).set).toBeNull();
  });
  it("doubles oxides in Redox Challenge only", () => {
    const rust = el("Fe", "Fe", "O", "O", "O");
    expect(score(rust, [], "redox_challenge").total).toBeGreaterThan(score(rust).total);
    const water = el("H", "H", "O");
    expect(score(water, [], "redox_challenge").total).toBe(score(water).total);
  });
  it("helpers only help when their condition is met", () => {
    const salt = el("Na", "Cl"), ammonia = el("N", "H", "H", "H");
    expect(score(salt, ["centrifuge"]).helpers).toEqual(["centrifuge"]);
    expect(score(ammonia, ["centrifuge"]).helpers).toEqual([]);
    expect(score(ammonia, ["fume_hood"]).total).toBe(score(ammonia).total);
  });
  it("the order helpers were bought in doesn't matter", () => {
    const c = el("Na", "Cl", "H", "Cl");
    expect(score(c, ["bunsen", "erlenmeyer"]).total).toBe(score(c, ["erlenmeyer", "bunsen"]).total);
  });
});

describe("a run", () => {
  it("never loses or copies a card, and always deals something that reacts", () => {
    const rnd = random(3);
    for (const mode of ["standard", "redox_challenge"] as const) {
      const deck = startingDeck(mode);
      let p = refill({ bench: [], stock: shuffle(deck, rnd), used: [] }, rnd);
      for (let i = 0; i < 300; i++) {
        expect(p.bench).toHaveLength(BENCH_SIZE);
        expect(canReact(p.bench)).toBe(true);
        expect([...p.bench, ...p.stock, ...p.used].map((c) => c.id).sort()).toEqual(deck.map((c) => c.id).sort());
        const play = shuffle(p.bench, rnd).slice(0, 1 + Math.floor(rnd() * MAX_PLAY));
        p = refill({ bench: p.bench.filter((c) => !play.includes(c)), stock: p.stock, used: [...p.used, ...play] }, rnd);
      }
    }
  });
  it("targets always rise", () => {
    for (const mode of ["standard", "redox_challenge", "endless"] as const) for (let r = 1; r < 20; r++) expect(targetFor(r + 1, mode)).toBeGreaterThan(targetFor(r, mode));
  });
  it("offers never repeat a helper you own, and new cards get unique ids", () => {
    const rnd = random(9);
    let deck = startingDeck("standard"), owned: string[] = [];
    for (let r = 1; r < 60; r++) {
      const list = offers(deck, r, owned, "standard", rnd);
      expect(list).toHaveLength(3);
      for (const o of list) if (o.type === "helper") expect(owned).not.toContain(o.id);
      ({ deck, owned } = takeOffer(deck, owned, list[r % 3], `t${r}`));
    }
    expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
  });
});
