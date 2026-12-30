import { beforeEach, expect, it, vi } from "vitest";
import type { GameMode } from "./data";

const saved: Record<string, string> = {};
vi.stubGlobal("localStorage", { getItem: (k: string) => saved[k] ?? null, setItem: (k: string, v: string) => void (saved[k] = v) });
const { useGame } = await import("./store");
const g = () => useGame.getState();
beforeEach(() => { for (const k in saved) delete saved[k]; });

/** Plays random cards for a while. Something must always be possible until the run is over. */
function autoplay(mode: GameMode, moves: number) {
  g().start(mode);
  for (let i = 0; i < moves && g().screen !== "end"; i++) {
    const s = g();
    if (s.screen === "shop") s.choose(Math.random() < 0.1 ? null : s.offers[i % 3]);
    else if (s.joules >= s.target) s.next();
    else if (s.plays === 0) mode === "endless" ? s.next() : s.finish();
    else {
      s.bench.slice(0, 1 + (i % 5)).forEach((c) => g().toggle(c.id));
      i % 7 === 0 && s.disposals ? g().dispose() : g().play();
      expect(g().bench).toHaveLength(7);
      expect(g().picked).toHaveLength(0);
    }
  }
}

it("Endless never gets stuck", () => {
  for (let i = 0; i < 40; i++) {
    autoplay("endless", 300);
    expect(g().round).toBeGreaterThan(20);
    g().finish();
    expect(g().screen).toBe("end");
  }
});

it("Standard and Redox runs always end", () => {
  for (const mode of ["standard", "redox_challenge"] as const) for (let i = 0; i < 60; i++) {
    autoplay(mode, 500);
    expect(g().screen).toBe("end");
    expect(g().round).toBeLessThanOrEqual(8);
  }
});

it("clearing round 8 wins and saves the run once", () => {
  g().start("standard");
  useGame.setState({ round: 8, joules: 1e6, runs: [] });
  g().next();
  g().finish();
  expect(g()).toMatchObject({ screen: "end", won: true });
  expect(g().runs).toHaveLength(1);
});

it("won't take a sixth card, or let you leave a round early", () => {
  g().start("standard");
  g().bench.forEach((c) => g().toggle(c.id));
  expect(g().picked).toHaveLength(5);
  g().next();
  expect(g().round).toBe(1);
});
