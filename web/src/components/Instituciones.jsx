import AnimatedTitle from "./AnimatedTitle";
import Reveal from "./Reveal";
import Button from "./Button";
import { ENLACES, INSTITUCIONES, TEXTOS } from "../data/content";

/* Sección "Admisiones": cuatro pasos con enlace */
export default function Instituciones() {
  return (
    <section id="instituciones" className="sec bg-paper text-ink">
      <div className="wrap">
        <Reveal as="p" className="eyebrow text-ink/60">{TEXTOS.admisiones.eyebrow}</Reveal>
        <AnimatedTitle text={TEXTOS.admisiones.titulo} className="max-w-[15ch]" />
        <Reveal delay={0.1}>
          <p className="lead mt-6 text-ink/60">
{TEXTOS.admisiones.texto}
          </p>
        </Reveal>

        <div className="mt-12 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {INSTITUCIONES.map((i) => (
            <a
              key={i.t + i.d}
              href={i.enlace}
              target="_blank"
              rel="noopener"
              style={{ "--acc": i.acc }}
              className="group flex min-h-[230px] flex-col justify-between bg-paper px-[26px] py-8 transition-colors duration-300 hover:bg-white"
            >
              <i className="block h-[34px] w-[34px] rounded-[9px] bg-[var(--acc)]" />
              <div>
                <h4 className="m-0 mb-2 mt-[14px] font-display text-[1.25rem] font-extrabold leading-none tracking-[-.01em]">
                  {i.t}
                </h4>
                <p className="m-0 text-[.9rem] text-ink/60">{i.d}</p>
                <span className="mt-4 inline-block font-mono text-[.62rem] tracking-[.02em] text-ink/45 transition-colors group-hover:text-ink">
                  Abrir ↗
                </span>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button href={ENLACES.inscripciones} variant="solid" target="_blank" rel="noopener" className="btn !bg-ink !text-white hover:!bg-fb-cyan">
            Inscripciones abiertas ↗
          </Button>
          <Button href={ENLACES.matriculas} variant="ghostDark" target="_blank" rel="noopener">
            Matrículas abiertas ↗
          </Button>
        </div>
      </div>
    </section>
  );
}
