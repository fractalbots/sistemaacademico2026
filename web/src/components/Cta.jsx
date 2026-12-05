import AnimatedTitle from "./AnimatedTitle";
import Reveal from "./Reveal";
import Button from "./Button";
import { CONTACTO, ENLACES, TEXTOS } from "../data/content";


export default function Cta() {
  return (
    <section
      id="contacto"
      className="relative overflow-hidden bg-ink py-[clamp(90px,14vw,190px)] text-center"
    >
      {/* mismo llenado del escudo que la portada: banda carmesí y filete dorado */}
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 top-[56%] bg-[linear-gradient(90deg,#B8922A,#F0C96A,#C9A84C)]"
        style={{ clipPath: "polygon(0 0,100% 22%,100% calc(22% + 6px),0 6px)" }}
      />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 top-[56%] bg-[linear-gradient(160deg,#9B1626,#C41E36)]"
        style={{ clipPath: "polygon(0 14px,100% calc(22% + 14px),100% 100%,0 100%)" }}
      />
      <div className="wrap relative z-10">
        <Reveal as="p" className="eyebrow justify-center text-white/60">{TEXTOS.contacto.eyebrow}</Reveal>
        <AnimatedTitle text={TEXTOS.contacto.titulo} className="mx-auto max-w-[12ch]" />
        <div className="my-8 flex flex-wrap justify-center gap-[10px]">
          {(TEXTOS.contacto.chips || []).map((i) => (
            <span key={i} className="chip-tag">{i}</span>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button href={ENLACES.inscripciones} variant="orange" target="_blank" rel="noopener">
            Inscribirme ↗
          </Button>
          <Button href={CONTACTO.whatsapp} variant="ghost" target="_blank" rel="noopener">
            WhatsApp
          </Button>
          <Button href={CONTACTO.tel} variant="ghost">{CONTACTO.telefono}</Button>
        </div>

        <div className="mx-auto mt-14 grid max-w-[1000px] gap-[18px] text-left md:grid-cols-[1fr_1.4fr]">
          <div className="rounded-[20px] border border-white/10 bg-ink/60 p-7 backdrop-blur-sm">
            <h4 className="m-0 mb-4 font-display text-[1.3rem] font-extrabold tracking-[-.01em]">Visítanos</h4>
            <p className="m-0 text-white/70">{CONTACTO.direccion}</p>
            <p className="m-0 mt-3">
              <a href={CONTACTO.tel} className="text-white/80 hover:text-fb-sky">{CONTACTO.telefono}</a>
            </p>
            <p className="m-0 mt-1">
              <a href={`mailto:${CONTACTO.correo}`} className="break-all text-white/80 hover:text-fb-sky">{CONTACTO.correo}</a>
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={ENLACES.facebook} target="_blank" rel="noopener" className="chip-tag hover:border-fb-sky hover:text-fb-sky">Facebook</a>
              <a href={ENLACES.instagram} target="_blank" rel="noopener" className="chip-tag hover:border-fb-sky hover:text-fb-sky">Instagram</a>
            </div>
          </div>
          <iframe
            title="Ubicación del colegio en el mapa"
            src={CONTACTO.mapa}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="min-h-[280px] w-full rounded-[20px] border border-white/10 grayscale-[.4]"
          />
        </div>
      </div>
    </section>
  );
}
