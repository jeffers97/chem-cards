import { create } from "zustand";
import type { GameMode } from "./data";
import {
  BENCH_SIZE, DISPOSALS, FINAL_ROUND, MAX_PLAY, offers, PLAYS, refill, score, shuffle, startingDeck, takeOffer, targetFor,
  type Card, type Offer, type Score,
} from "./engine";

export interface Run { mode: GameMode; joules: number; rounds: number; won: boolean; products: string[]; date: string }
export type Screen = "title" | "modes" | "play" | "shop" | "end";

interface State {
  screen: Screen;
  mode: GameMode;
  deck: Card[];
  bench: Card[];
  stock: Card[];
  used: Card[];
  picked: string[];
  owned: string[];
  offers: Offer[];
  round: number;
  target: number;
  joules: number;
  plays: number;
  disposals: number;
  total: number;
  bestPlay: number;
  made: string[];
  cleared: number;
  won: boolean;
  last: (Score & { n: number }) | null;
  runs: Run[];

  go: (screen: Screen) => void;
  start: (mode: GameMode) => void;
  toggle: (id: string) => void;
  clear: () => void;
  play: () => void;
  dispose: () => void;
  next: () => void;
  choose: (offer: Offer | null) => void;
  finish: (won?: boolean) => void;
}

const KEY = "chem-cards-runs";
const load = (): Run[] => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const fresh = (deck: Card[], round: number, mode: GameMode) => ({
  ...refill({ bench: [], stock: shuffle(deck, Math.random), used: [] }, Math.random),
  deck, round, target: targetFor(round, mode), joules: 0, plays: PLAYS, disposals: DISPOSALS, picked: [], last: null,
});

export const useGame = create<State>()((set, get) => ({
  screen: "title", mode: "standard", deck: [], bench: [], stock: [], used: [], picked: [], owned: [], offers: [],
  round: 1, target: 0, joules: 0, plays: PLAYS, disposals: DISPOSALS, total: 0, bestPlay: 0, made: [], cleared: 0, won: false, last: null,
  runs: load(),

  go: (screen) => set({ screen }),

  start: (mode) => set({ ...fresh(startingDeck(mode), 1, mode), mode, screen: "play", owned: [], offers: [], total: 0, bestPlay: 0, made: [], cleared: 0, won: false }),

  toggle: (id) => {
    const { picked } = get();
    if (picked.includes(id)) set({ picked: picked.filter((p) => p !== id) });
    else if (picked.length < MAX_PLAY) set({ picked: [...picked, id] });
  },
  clear: () => set({ picked: [] }),

  play: () => {
    const s = get();
    if (!s.picked.length || s.plays <= 0 || s.joules >= s.target) return;
    const cards = s.bench.filter((c) => s.picked.includes(c.id));
    const result = score(cards, s.owned, s.mode);
    const piles = refill({ bench: s.bench.filter((c) => !cards.includes(c)), stock: s.stock, used: [...s.used, ...cards] }, Math.random);
    set({
      ...piles,
      picked: [],
      plays: s.plays - 1,
      joules: s.joules + result.total,
      total: s.total + result.total,
      bestPlay: Math.max(s.bestPlay, result.total),
      made: [...new Set([...s.made, ...result.products.map((p) => p.formula)])],
      last: { ...result, n: (s.last?.n ?? 0) + 1 },
    });
  },

  dispose: () => {
    const s = get();
    if (!s.picked.length || s.disposals <= 0) return;
    const gone = s.bench.filter((c) => s.picked.includes(c.id));
    set({ ...refill({ bench: s.bench.filter((c) => !gone.includes(c)), stock: s.stock, used: [...s.used, ...gone] }, Math.random), picked: [], disposals: s.disposals - 1 });
  },

  /** Leaves a finished round. Only Endless lets you move on after missing the target, and then without an upgrade. */
  next: () => {
    const s = get();
    const hit = s.joules >= s.target;
    if (!hit && !(s.mode === "endless" && s.plays === 0)) return;
    const cleared = s.cleared + (hit ? 1 : 0);
    set({ cleared });
    if (hit && s.mode !== "endless" && s.round >= FINAL_ROUND) return get().finish(true);
    if (!hit) return set(fresh(s.deck, s.round + 1, s.mode));
    set({ screen: "shop", picked: [], offers: offers(s.deck, s.round + 1, s.owned, s.mode, Math.random) });
  },

  choose: (offer) => {
    const s = get();
    if (s.screen !== "shop") return;
    const kept = offer ? takeOffer(s.deck, s.owned, offer, `r${s.round}`) : { deck: s.deck, owned: s.owned };
    set({ ...fresh(kept.deck, s.round + 1, s.mode), owned: kept.owned, offers: [], screen: "play" });
  },

  finish: (won = false) => {
    const s = get();
    if (s.screen === "end") return;
    const run: Run = { mode: s.mode, joules: s.total, rounds: s.cleared, won, products: s.made, date: new Date().toISOString() };
    const runs = [...s.runs, run].sort((a, b) => b.joules - a.joules).slice(0, 20);
    try {
      localStorage.setItem(KEY, JSON.stringify(runs));
    } catch {
      // Private browsing: the list just won't outlive the tab.
    }
    set({ screen: "end", won, runs });
  },
}));

export { BENCH_SIZE };
