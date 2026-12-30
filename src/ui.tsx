import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { COMPOUNDS, ELEMENTS, FAMILY_COLOR } from "./game/data";
import { cardEnergy, cardName, type Card } from "./game/engine";

export const art = (name: string) => `./art/${name}.webp`;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const TONES = {
  cyan: "from-cyan-600 to-blue-700 shadow-cyan-500/30",
  red: "from-red-600 to-orange-700 shadow-red-500/25",
  purple: "from-purple-600 to-pink-700 shadow-purple-500/30",
  green: "from-green-600 to-emerald-700 shadow-green-500/25",
  orange: "from-orange-600 to-red-600 shadow-orange-500/25",
};
export type Tone = keyof typeof TONES;

export function Button({ tone = "cyan", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      {...rest}
      className={cx(
        "min-h-[48px] rounded-xl px-4 sm:px-6 font-pixel text-[11px] sm:text-xs leading-relaxed text-white transition-transform",
        rest.disabled ? "bg-gray-800 text-gray-400 cursor-not-allowed" : `bg-gradient-to-r shadow-lg hover:scale-[1.03] active:scale-95 ${TONES[tone]}`,
        className,
      )}
    />
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      before?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-3" onClick={onClose}>
      <motion.div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl border-2 border-cyan-500/50 bg-[#1a1a2e] outline-none"
      >
        <div className="flex items-center justify-between p-4 pb-2 sm:p-6 sm:pb-3">
          <h2 className="font-pixel text-sm sm:text-base">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center text-gray-300 hover:text-white"><X /></button>
        </div>
        <div className="overflow-y-auto px-4 pb-5 sm:px-6">{children}</div>
      </motion.div>
    </div>
  );
}

function Bottle({ color, symbol, number }: { color: string; symbol: string; number: number }) {
  return (
    <svg viewBox="0 0 100 150" className="h-full w-full" aria-hidden>
      <rect x="35" y="1" width="30" height="20" rx="3" fill="#d4d4d8" stroke="#a1a1aa" strokeWidth="2" />
      <rect x="32" y="18" width="36" height="12" rx="2" fill="#78716c" stroke="#57534e" />
      <path d="M30 30v5Q15 45 15 60v70q0 15 15 15h40q15 0 15-15V60Q85 45 70 35v-5Z" fill="rgba(255,255,255,.15)" stroke="#a1a1aa" strokeWidth="2" />
      <path d="M18 65v63q0 14 14 14h36q14 0 14-14V65q0-5-14-10H32Q18 60 18 65Z" fill={color} opacity=".85" />
      <path d="M25 45Q20 55 20 70h2Q22 55 27 45Z" fill="rgba(255,255,255,.4)" />
      <ellipse cx="30" cy="80" rx="5" ry="16" fill="rgba(255,255,255,.3)" />
      <rect x="25" y="74" width="50" height="46" rx="5" fill="#fff" fillOpacity=".94" stroke="#cbd5e1" strokeWidth="2" />
      <text x="50" y="102" textAnchor="middle" fontSize="27" fontWeight="700" fill="#1f2937">{symbol}</text>
      <text x="50" y="115" textAnchor="middle" fontSize="11" fill="#4b5563">{number}</text>
    </svg>
  );
}

export function GameCard({ card, picked, dim, onClick }: { card: Card; picked: boolean; dim: boolean; onClick: () => void }) {
  const element = card.kind === "element" ? ELEMENTS[card.key] : null;
  const compound = element ? null : COMPOUNDS[card.key];
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: dim ? 0.45 : 1, y: picked ? -14 : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      onClick={onClick}
      aria-pressed={picked}
      aria-label={`${cardName(card)}, ${cardEnergy(card)} joules${card.level > 1 ? `, level ${card.level}` : ""}`}
      className={cx(
        "relative flex w-[78px] flex-col items-center rounded-lg pb-1.5 sm:w-[112px]",
        picked && "bg-cyan-300/15 shadow-[0_0_26px_rgba(103,232,249,.75)] ring-2 ring-cyan-300",
      )}
    >
      <span className="grid h-[104px] w-full place-items-center sm:h-[150px]">
        {element ? (
          <Bottle color={FAMILY_COLOR[element.family]} symbol={card.key} number={element.number} />
        ) : (
          <span className="paper flex h-full w-full flex-col justify-center rounded-lg border-2 border-[#5b4a34]">
            <img src={art(compound!.image)} alt="" className="art w-full" />
            <span className="text-center text-[13px] font-bold sm:text-base">{compound!.formula}</span>
          </span>
        )}
      </span>
      <span className="mt-1 text-[11px] font-medium leading-tight sm:text-sm">{cardName(card)}</span>
      <span className="text-xs font-bold text-cyan-300 sm:text-sm">{cardEnergy(card)} J</span>
      {card.level > 1 && <span className="absolute right-0 top-0 rounded bg-amber-400 px-1.5 text-xs font-bold text-black">Lv {card.level}</span>}
    </motion.button>
  );
}

/** Falling confetti for a perfect play or a win. */
export function Confetti({ count = 30 }: { count?: number }) {
  const colors = ["#ff00ff", "#00ffff", "#ffff00", "#ff00aa", "#00ff88"];
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <motion.div
          key={i}
          initial={{ x: `${(i * 37) % 100}vw`, y: -20, opacity: 1 }}
          animate={{ y: "110vh", rotate: i % 2 ? 360 : -360, opacity: 0 }}
          transition={{ duration: 1.4 + (i % 7) * 0.16, delay: (i % 5) * 0.08, ease: "linear" }}
          style={{ position: "absolute", width: 6 + (i % 4) * 2, height: 10 + (i % 4) * 2, background: colors[i % 5] }}
        />
      ))}
    </div>
  );
}
