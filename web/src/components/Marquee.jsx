import { useState } from "react";
import { MARQUEE } from "../data/content";

const DOTS = ["bg-fb-orange", "bg-fb-cyan", "bg-fb-green", "bg-fb-purple"];

/* Cinta en movimiento. Se detiene al pasar el ratón, con el botón de pausa
   (WCAG 2.2.2) y siempre que el sistema pida "reducir movimiento". */
export default function Marquee() {
  const [pausa, setPausa] = useState(false);
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div className={`group relative overflow-hidden border-y border-white/10 bg-ink py-[18px] ${pausa ? "marquee-paused" : ""}`}>
      <div className="flex w-max animate-slide group-hover:[animation-play-state:paused]" aria-hidden>
        {items.map((m, i) => (
          <span
            key={`${m}-${i}`}
            className="flex items-center gap-[26px] px-[26px] font-display text-[clamp(1.1rem,2.3vw,1.9rem)] font-extrabold tracking-[-.01em] text-white/90"
          >
            {m}
            <i className={`block h-[9px] w-[9px] rounded-full ${DOTS[i % 4]}`} />
          </span>
        ))}
      </div>
      <p className="sr-only">{MARQUEE.join(", ")}</p>
      <button
        type="button"
        onClick={() => setPausa((p) => !p)}
        aria-pressed={pausa}
        aria-label={pausa ? "Reanudar movimiento" : "Pausar movimiento"}
        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-ink/80 text-[.8rem] text-white/80 ring-1 ring-white/20 backdrop-blur hover:bg-white hover:text-ink motion-reduce:hidden"
      >
        {pausa ? "▶" : "❚❚"}
      </button>
    </div>
  );
}
