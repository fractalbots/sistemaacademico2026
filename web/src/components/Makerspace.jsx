import AnimatedTitle from "./AnimatedTitle";
import Reveal from "./Reveal";
import ImageParallax from "./ImageParallax";
import { FILOSOFIA, IMAGENES, TEXTOS } from "../data/content";

/* Sección "Filosofía institucional": misión, visión y valores */
export default function Makerspace() {
  return (
    <section id="filosofia" className="sec bg-paper text-ink">
      <div className="wrap grid items-center gap-[clamp(32px,5vw,72px)] lg:grid-cols-2">
        <div>
          <Reveal as="p" className="eyebrow text-ink/60">{TEXTOS.filosofia.eyebrow}</Reveal>
          <AnimatedTitle text={TEXTOS.filosofia.titulo} size="d-md" className="max-w-[15ch]" />
          <Reveal delay={0.1}>
            <p className="lead mt-6 text-ink/60">{FILOSOFIA.mision}</p>
          </Reveal>
          <div className="mt-9 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2">
            {FILOSOFIA.puntos.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.06}>
                <div className="h-full bg-paper p-6">
                  <h4 className="m-0 mb-2 font-display text-[1.05rem] font-extrabold tracking-[-.01em] text-fb-purple">
                    {p.t}
                  </h4>
                  <p className="m-0 text-[.88rem] text-ink/60">{p.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.1}>
          <ImageParallax
            src={IMAGENES.mision}
            alt="Estudiantes del Colegio Charles Babbage"
            speed={0.16}
            overlay={false}
            className="aspect-[4/5] w-full rounded-[24px] border border-ink/10 bg-ink-800 lg:aspect-[3/4]"
          />
        </Reveal>
      </div>
    </section>
  );
}
