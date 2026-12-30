import { motion, MotionConfig } from "framer-motion";
import { Beaker, FlaskConical, Flame, Infinity as Loop, Skull, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { COMPOUNDS, ELEMENTS, FAMILY_COLOR, HELPERS, RECIPES, type GameMode } from "./game/data";
import { possible, type Offer } from "./game/engine";
import { useGame } from "./game/store";
import { Play } from "./Play";
import { sound } from "./sound";
import { art, Button, Confetti, cx, Dialog, type Tone } from "./ui";

const n = (v: number) => v.toLocaleString("en-US");
const MODES: { id: GameMode; name: string; text: string; icon: typeof Beaker; tone: Tone }[] = [
  { id: "standard", name: "Standard", text: "Eight rounds, each with a higher target. Start with hydrogen, oxygen, carbon, nitrogen, sodium and chlorine.", icon: Beaker, tone: "cyan" },
  { id: "redox_challenge", name: "Redox Challenge", text: "Start with iron, copper and zinc. Oxides give double energy, and the targets are higher to match.", icon: Flame, tone: "orange" },
  { id: "endless", name: "Endless", text: "Miss a target and you keep going, but only cleared rounds earn an upgrade. How much can you make?", icon: Loop, tone: "purple" },
];
const modeName = (id: GameMode) => MODES.find((m) => m.id === id)?.name ?? "";
const page = "flex min-h-full flex-col items-center justify-center bg-gradient-to-b from-[#1a1a2e] via-[#16213e] to-[#0f0f23] px-4 py-8";
const title = "bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text font-pixel text-transparent";

function Title({ onManual }: { onManual: () => void }) {
  const go = useGame((s) => s.go);
  return (
    <main className={page}>
      <FlaskConical className="mb-6 h-20 w-20 text-cyan-400" aria-hidden />
      <h1 className={cx(title, "text-center text-3xl leading-snug sm:text-5xl")}>Chem Cards</h1>
      <p className="mb-10 mt-6 max-w-md text-center text-lg leading-relaxed text-cyan-100">Your hands are molecules. Combine elements, waste no atoms and build up your lab over eight rounds.</p>
      <Button className="px-10 py-5" onClick={() => go("modes")}>Start research</Button>
      <button onClick={onManual} className="mt-4 min-h-[44px] px-4 text-cyan-200 underline underline-offset-4">How to play</button>
    </main>
  );
}

function Modes() {
  const { start, runs } = useGame();
  return (
    <main className={page}>
      <h1 className={cx(title, "mb-8 text-center text-xl leading-relaxed sm:text-3xl")}>Pick a mode</h1>
      <div className="grid w-full max-w-5xl gap-4 md:grid-cols-3 md:gap-6">
        {MODES.map((m) => {
          const best = Math.max(0, ...runs.filter((r) => r.mode === m.id).map((r) => r.joules));
          return (
            <div key={m.id} className="flex flex-col rounded-xl border-2 border-[#3a3a5a] bg-[#1a1a2e] p-5 md:p-6">
              <h2 className="flex items-center gap-3 text-xl font-bold"><m.icon className="h-7 w-7 text-cyan-300" aria-hidden />{m.name}</h2>
              <p className="mb-4 mt-2 flex-1 text-base text-gray-200">{m.text}</p>
              {best > 0 && <p className="mb-3 text-yellow-300">Best: {n(best)} J</p>}
              <Button tone={m.tone} onClick={() => start(m.id)} aria-label={`Play ${m.name}`}>Play</Button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

function offerText(o: Offer, level: number) {
  if (o.type === "helper") {
    const h = HELPERS.find((x) => x.id === o.id)!;
    return { label: h.kind === "scientist" ? "Scientist" : "Equipment", tone: h.kind === "scientist" ? "bg-purple-700" : "bg-emerald-700", name: h.name, text: h.text, image: h.image };
  }
  if (o.type === "upgrade") return { label: "Upgrade", tone: "bg-orange-700", name: `Better ${ELEMENTS[o.key].name.toLowerCase()}`, text: `Every ${ELEMENTS[o.key].name.toLowerCase()} card goes to level ${level + 1}, for +2 J each`, symbol: o.key };
  if (o.kind === "element") return { label: "New cards", tone: "bg-blue-700", name: `${ELEMENTS[o.key].name} ×2`, text: `${ELEMENTS[o.key].fact}. Adds two cards to your deck`, symbol: o.key };
  const c = COMPOUNDS[o.key];
  return { label: "Molecule", tone: "bg-green-700", name: c.name, text: `${c.fact}. Counts as a finished molecule by itself`, image: c.image };
}

function Shop() {
  const { offers, choose, round, deck } = useGame();
  return (
    <main className={page}>
      <h1 className={cx(title, "text-center text-lg leading-relaxed sm:text-3xl")}>Round {round} complete!</h1>
      <p className="mb-6 mt-2 text-lg text-gray-200">Choose one thing for your lab</p>
      <div className="flex w-full max-w-4xl flex-col gap-3 sm:flex-row sm:justify-center sm:gap-6">
        {offers.map((o, i) => {
          const key = "key" in o ? o.key : "";
          const t = offerText(o, deck.find((c) => c.key === key)?.level ?? 1);
          return (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              whileHover={{ y: -6 }}
              onClick={() => { sound("purchase"); choose(o); }}
              className="paper grid grid-cols-[92px_1fr] items-center gap-x-4 rounded-lg border-4 border-[#3d4a3d] p-3 text-left sm:flex sm:w-60 sm:flex-col sm:p-4 sm:text-center"
            >
              <span className="row-span-3 grid h-[84px] w-[92px] place-items-center overflow-hidden rounded-md border-2 border-[#1a2a2a] bg-[#26403f] sm:h-32 sm:w-full">
                {t.image ? <img src={art(t.image)} alt="" className={cx("art h-full w-full", t.label === "Equipment" ? "bg-[#eee3cd] object-contain" : "object-cover")} /> : <b className="text-4xl sm:text-5xl" style={{ color: FAMILY_COLOR[ELEMENTS[t.symbol!].family] }}>{t.symbol}</b>}
              </span>
              <span className={cx("justify-self-start rounded px-2 py-0.5 text-sm font-bold text-white sm:mt-3", t.tone)}>{t.label}</span>
              <span className="text-lg font-bold leading-tight sm:mt-2">{t.name}</span>
              <span className="text-[15px] leading-snug sm:mt-1">{t.text}</span>
            </motion.button>
          );
        })}
      </div>
      <button onClick={() => choose(null)} className="mt-6 min-h-[44px] px-4 text-cyan-200 underline underline-offset-4">Skip</button>
    </main>
  );
}

function End() {
  const g = useGame();
  const Icon = g.won ? Trophy : g.cleared ? Beaker : Skull;
  useEffect(() => {
    sound(g.won || g.cleared ? "reaction" : "fail");
  }, []);
  const stats = [["Rounds cleared", String(g.cleared)], ["Best reaction", `${n(g.bestPlay)} J`], ["Total energy", `${n(g.total)} J`], ["Different molecules", `${g.made.length} of ${RECIPES.length + Object.keys(COMPOUNDS).length}`]];
  return (
    <main className={page}>
      {g.won && <Confetti count={70} />}
      <Icon className={cx("mb-5 h-16 w-16", g.won ? "text-yellow-300" : g.cleared ? "text-cyan-300" : "text-red-300")} aria-hidden />
      <h1 className={cx(title, "text-center text-2xl leading-relaxed sm:text-4xl")}>{g.won ? "You won!" : g.cleared ? "Good run" : "Run over"}</h1>
      <p className="mt-2 text-center text-lg text-gray-200">{g.won ? `All eight ${modeName(g.mode)} rounds cleared.` : `You reached round ${g.round}.`}</p>
      <dl className="my-7 grid w-full max-w-xl grid-cols-2 gap-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-[#3a3a5a] bg-black/30 p-3 sm:p-4"><dt className="text-sm text-gray-300">{k}</dt><dd className="text-xl font-bold text-cyan-200 sm:text-3xl">{v}</dd></div>
        ))}
      </dl>
      {g.made.length > 0 && <p className="mb-7 max-w-xl text-center text-lg leading-relaxed text-cyan-100">{g.made.join("  ·  ")}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        <Button tone="green" onClick={() => g.start(g.mode)}>New run</Button>
        <Button tone="purple" onClick={() => g.go("modes")}>Change mode</Button>
      </div>
    </main>
  );
}

function Manual({ onClose }: { onClose: () => void }) {
  const { bench, screen, owned } = useGame();
  const [find, setFind] = useState("");
  const ready = screen === "play" ? possible(bench) : [];
  const q = find.trim().toLowerCase();
  const list = RECIPES.filter((r) => !q || r.name.toLowerCase().includes(q) || Object.keys(r.atoms).some((s) => s.toLowerCase() === q || ELEMENTS[s].name.toLowerCase().startsWith(q)));
  list.sort((a, b) => Number(ready.includes(b)) - Number(ready.includes(a)));
  return (
    <Dialog title="Lab manual" onClose={onClose}>
      <ol className="list-decimal space-y-2 pl-5 text-base text-gray-100">
        <li>Pick up to five bottles that make molecules. Two hydrogens and an oxygen make water.</li>
        <li>Each atom counts once, so sodium and hydrogen can't share one chlorine.</li>
        <li>Leftover atoms cut your score by the mass they waste. Chemists call this <b className="text-cyan-300">atom economy</b>.</li>
        <li>Use every atom you picked and your score <b className="text-green-300">doubles</b>. Making two molecules at once is even better.</li>
        <li>Two or more alkali metals, halogens, noble gases or transition metals score as a set.</li>
        <li>You get four reactions and three swaps to reach each target.</li>
      </ol>
      {owned.length > 0 && (
        <>
          <h3 className="mb-2 mt-6 text-lg font-bold">Your lab</h3>
          <ul className="space-y-1 text-gray-100">{owned.map((id) => { const h = HELPERS.find((x) => x.id === id)!; return <li key={id}><b>{h.name}:</b> {h.text}</li>; })}</ul>
        </>
      )}
      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{RECIPES.length} molecules</h3>
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search by name or element" aria-label="Search molecules" className="min-h-[44px] w-full rounded-lg border border-cyan-500/40 bg-black/30 px-3 text-base sm:w-64" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((r) => (
          <li key={r.name} className={cx("rounded-lg border p-3", ready.includes(r) ? "border-green-400/70 bg-green-500/10" : "border-white/10 bg-black/25")}>
            <p className="flex justify-between gap-2"><b>{r.formula} <span className="font-normal">{r.name}</span></b></p>
            <p className="text-sm text-gray-300">{r.fact}</p>
            <p className="text-sm"><span className="text-yellow-300">+{r.energy} J</span> <span className="text-purple-300">+{r.mult} mult</span>{ready.includes(r) && <span className="text-green-300"> On your bench</span>}</p>
          </li>
        ))}
      </ul>
      {!list.length && <p className="text-gray-300">Nothing matches “{find}”.</p>}
    </Dialog>
  );
}

function Runs({ onClose }: { onClose: () => void }) {
  const runs = useGame((s) => s.runs);
  return (
    <Dialog title="Best runs" onClose={onClose}>
      {!runs.length && <p className="py-6 text-gray-200">No finished runs yet. They're saved in this browser.</p>}
      <ol className="space-y-2">
        {runs.map((r, i) => (
          <li key={r.date + i} className={cx("flex items-center gap-3 rounded-lg border p-3", i ? "border-white/10 bg-black/25" : "border-yellow-400/50 bg-yellow-500/10")}>
            <span className="w-7 text-center font-bold text-gray-300">{i + 1}</span>
            <span className="flex-1"><b>{modeName(r.mode)}</b>{r.won && <span className="text-yellow-300"> Won</span>}<br /><span className="text-sm text-gray-300">{r.rounds} rounds, {r.products.length} molecules, {new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></span>
            <span className="text-lg font-bold text-cyan-300">{n(r.joules)} J</span>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const [panel, setPanel] = useState<"manual" | "runs" | null>(null);
  const close = useCallback(() => setPanel(null), []);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollTo(0, 0); // braces matter: newer browsers return a promise here, which React would treat as cleanup
  }, [screen]);
  return (
    <MotionConfig reducedMotion="user">
      <div ref={top} className="h-full overflow-y-auto overflow-x-hidden">
        {screen === "title" && <Title onManual={() => setPanel("manual")} />}
        {screen === "modes" && <Modes />}
        {screen === "play" && <Play onManual={() => setPanel("manual")} onRuns={() => setPanel("runs")} />}
        {screen === "shop" && <Shop />}
        {screen === "end" && <End />}
      </div>
      {panel === "manual" && <Manual onClose={close} />}
      {panel === "runs" && <Runs onClose={close} />}
    </MotionConfig>
  );
}
