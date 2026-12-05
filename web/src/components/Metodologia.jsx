import AnimatedTitle from "./AnimatedTitle";
import Reveal from "./Reveal";
import { METODO, TEXTOS } from "../data/content";

export default function Metodologia() {
  return (
    <section id="metodologia" className="sec">
      <div className="wrap grid items-start gap-[clamp(28px,5vw,70px)] lg:grid-cols-[.85fr_1.15fr]">
        <div className="lg:sticky lg:top-[120px]">
          <Reveal as="p" className="eyebrow text-white/60">{TEXTOS.steam.eyebrow}</Reveal>
          <AnimatedTitle text={TEXTOS.steam.titulo} size="d-md" className="max-w-[11ch]" />
          <Reveal delay={0.1}>
            <p className="lead mt-[22px] text-[1rem] text-white/60">
{TEXTOS.steam.texto}
            </p>
          </Reveal>
        </div>

        <div className="border-t border-white/10">
          {METODO.map((m, i) => (
            <Reveal key={m.n + m.t} delay={i * 0.05}>
              <div className="grid grid-cols-[64px_1fr] gap-[18px] border-b border-white/10 py-[26px] transition-[padding] duration-500 ease-soft hover:pl-[14px]">
                <b className="font-display text-[2.2rem] font-extrabold leading-none text-fb-sky">{m.n}</b>
                <div>
                  <h4 className="m-0 mb-[6px] font-display text-[1.5rem] font-extrabold leading-none tracking-[-.01em]">
                    {m.t}
                  </h4>
                  <p className="m-0 text-[.95rem] text-white/60">{m.d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
