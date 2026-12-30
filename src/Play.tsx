import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Flag, Trophy, Volume2, VolumeX } from "lucide-react";
import { useMemo, useState } from "react";
import { FAMILY_NAME, HELPERS } from "./game/data";
import { FINAL_ROUND, MAX_PLAY, PERFECT_BONUS, score, type Score } from "./game/engine";
import { useGame } from "./game/store";
import { sound, useSound } from "./sound";
import { art, Button, Confetti, cx, GameCard } from "./ui";

const n = (v: number) => v.toLocaleString("en-US");

function Helpers({ active }: { active: string[] }) {
  const owned = useGame((s) => s.owned);
  const [open, setOpen] = useState<string | null>(null);
  const shown = HELPERS.find((h) => h.id === open && owned.includes(h.id));
  if (!owned.length) return <p className="py-3 text-center text-sm text-gray-300">Clear a round to hire a scientist or pick up lab equipment.</p>;
  return (
    <div>
      <div className="flex justify-start gap-2 overflow-x-auto py-2 sm:justify-center">
        {owned.map((id) => {
          const h = HELPERS.find((x) => x.id === id)!;
          const on = active.includes(id);
          return (
            <button
              key={id}
              title={`${h.name}: ${h.text}`}
              aria-expanded={open === id}
              onClick={() => setOpen(open === id ? null : id)}
              className={cx(
                "w-[72px] flex-none rounded-lg border-2 bg-[#1a1a2e] p-1 transition-shadow sm:w-24",
                on ? "border-yellow-300 shadow-[0_0_16px_rgba(253,224,71,.7)]" : h.kind === "scientist" ? "border-purple-500/70" : "border-cyan-500/70",
              )}
            >
              <img src={art(h.image)} alt="" className="art h-12 w-full rounded object-cover sm:h-16" />
              <span className="mt-1 block text-[11px] leading-tight sm:text-xs">{h.name}</span>
            </button>
          );
        })}
      </div>
      {shown && <p className="pb-2 text-center text-sm text-cyan-200"><b>{shown.name}:</b> {shown.text}</p>}
    </div>
  );
}

function Working({ s }: { s: Score }) {
  if (!s.total) return <p className="text-sm text-gray-300">Nothing reacts yet. Try two hydrogens and an oxygen, or sodium and chlorine.</p>;
  return (
    <>
      <p className="text-lg font-bold leading-snug text-white sm:text-4xl">
        {s.set ? `${FAMILY_NAME[s.set]} set` : s.products.map((p) => p.formula).join("  +  ")}
      </p>
      <p className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2 text-sm text-gray-200 sm:text-xl">
        <span><b className="text-yellow-300">{s.energy}</b> J</span>
        <span>× <b className="text-purple-300">{s.mult.toFixed(1)}</b></span>
        {!s.set && (s.perfect
          ? <span>× <b className="text-green-300">{PERFECT_BONUS}</b> no waste</span>
          : <span>× <b className="text-red-300">{Math.round(s.economy * 100)}%</b> atom economy</span>)}
        <span>= <b className="text-xl text-green-300 sm:text-4xl">{n(s.total)} J</b></span>
      </p>
    </>
  );
}

export function Play({ onManual, onRuns }: { onManual: () => void; onRuns: () => void }) {
  const g = useGame();
  const { on, toggle } = useSound();
  const cards = g.bench.filter((c) => g.picked.includes(c.id));
  const preview = useMemo(() => score(cards, g.owned, g.mode), [g.picked, g.bench, g.owned, g.mode]);
  const hit = g.joules >= g.target;
  const out = !hit && g.plays === 0;
  const endless = g.mode === "endless";

  const run = () => {
    sound(preview.total ? "reaction" : "fail");
    g.play();
  };
  const icon = "grid h-11 w-11 place-items-center rounded-xl border-2 border-cyan-500/30 bg-black/40 hover:border-cyan-400";

  return (
    <div className="flex min-h-full flex-col bg-[radial-gradient(ellipse_at_top_left,#0e2a3a_0,transparent_45%),radial-gradient(ellipse_at_bottom_right,#1a1f4a_0,transparent_50%)]">
      {g.last?.perfect && g.last.products.length > 1 && <Confetti key={g.last.n} />}

      <div className="flex items-center justify-between gap-2 px-3 pt-3 sm:px-6">
        <p className="font-pixel text-[11px] leading-relaxed text-cyan-300 sm:text-sm">Round {g.round}{endless ? "" : ` of ${FINAL_ROUND}`}</p>
        <div className="flex gap-2">
          <button className={icon} onClick={onManual} aria-label="Lab manual" title="Lab manual"><BookOpen className="h-5 w-5 text-cyan-300" /></button>
          <button className={icon} onClick={onRuns} aria-label="Best runs" title="Best runs"><Trophy className="h-5 w-5 text-yellow-400" /></button>
          <button className={icon} onClick={toggle} aria-label={on ? "Turn sound off" : "Turn sound on"} title="Sound">{on ? <Volume2 className="h-5 w-5 text-cyan-300" /> : <VolumeX className="h-5 w-5 text-gray-300" />}</button>
          <button className={icon} onClick={() => g.finish()} aria-label="End run" title="End run"><Flag className="h-5 w-5 text-red-300" /></button>
        </div>
      </div>

      <div className="px-3 sm:px-6"><Helpers active={cards.length ? preview.helpers : g.last?.helpers ?? []} /></div>

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-6">
        <div className="rounded-xl border-2 border-cyan-500/40 bg-black/50 p-3 sm:p-4">
          <div className="flex items-end justify-between gap-3">
            <p className="text-3xl font-bold tabular-nums text-cyan-300 sm:text-5xl">{n(g.joules)}<span className="text-lg sm:text-2xl"> J</span></p>
            <p className="text-right text-sm text-purple-200 sm:text-base">Target <b className="text-xl text-white sm:text-3xl">{n(g.target)} J</b></p>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
            <motion.div className={cx("h-full rounded-full", hit ? "bg-green-400" : "bg-gradient-to-r from-cyan-500 to-purple-500")} initial={false} animate={{ width: `${Math.min(100, (g.joules / g.target) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="mx-auto grid min-h-[104px] w-full max-w-3xl flex-1 content-center px-3 py-3 text-center sm:min-h-[140px]" aria-live="polite">
        {cards.length ? <Working s={preview} /> : g.last ? (
          <AnimatePresence mode="wait">
            <motion.div key={g.last.n} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <p className={cx("font-pixel text-sm leading-relaxed sm:text-xl", g.last.total ? "text-green-300" : "text-red-300")}>{g.last.total ? `+${n(g.last.total)} J` : "No reaction"}{g.last.perfect && g.last.total ? " No waste!" : ""}</p>
              {g.last.products.map((p, i) => <p key={i} className="mt-1 text-sm text-gray-200 sm:text-base"><b className="text-white">{p.formula} {p.name}.</b> {p.fact}.</p>)}
              {g.last.leftover.length > 0 && g.last.total > 0 && <p className="mt-1 text-sm text-red-200">{Math.round((1 - g.last.economy) * 100)}% of the mass was wasted.</p>}
            </motion.div>
          </AnimatePresence>
        ) : (
          <p className="text-base text-gray-200">Pick up to {MAX_PLAY} bottles that make molecules. Use every atom you pick to double your score.</p>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-wrap justify-center gap-2 px-3 sm:gap-4">
        {hit ? (
          <Button tone="purple" className="w-full sm:w-auto sm:px-12" onClick={g.next}>{g.round >= FINAL_ROUND && !endless ? "Finish the run" : "Next round"}</Button>
        ) : out ? (
          <div className="w-full text-center">
            <p className="mb-2 text-base text-red-200">Out of plays, {n(g.target - g.joules)} J short.{endless ? " No upgrade this time." : ""}</p>
            <Button tone="purple" className="w-full sm:w-auto sm:px-12" onClick={() => (endless ? g.next() : (sound("fail"), g.finish()))}>{endless ? "Next round" : "See results"}</Button>
          </div>
        ) : (
          <>
            <Button className="flex-[3] sm:flex-none sm:px-10" disabled={!cards.length} onClick={run}>React ({g.plays} left)</Button>
            <Button tone="red" className="flex-[2] sm:flex-none" disabled={!cards.length || !g.disposals} onClick={() => { sound("pour"); g.dispose(); }}>Swap ({g.disposals})</Button>
          </>
        )}
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-2 gap-y-4 px-2 pb-6 pt-7 sm:gap-x-4 sm:pb-8">
        {g.bench.map((c) => (
          <GameCard key={c.id} card={c} picked={g.picked.includes(c.id)} dim={(hit || out) || (g.picked.length >= MAX_PLAY && !g.picked.includes(c.id))} onClick={() => { if (hit || out) return; sound("select"); g.toggle(c.id); }} />
        ))}
      </div>
    </div>
  );
}
