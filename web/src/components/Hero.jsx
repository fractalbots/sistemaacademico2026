import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Button from "./Button";
import { ENLACES, IMAGENES, TEXTOS } from "../data/content";
import { prefersReducedMotion } from "../lib/hooks";
import { usePointerWhenVisible } from "../lib/pointer";

gsap.registerPlugin(ScrollTrigger, useGSAP);
/* En celular la barra del navegador aparece/desaparece al hacer scroll:
   sin esto el parallax daría saltos. */
ScrollTrigger.config({ ignoreMobileResize: true });

/*
 * PORTADA
 * El fondo repite el "llenado" del escudo: campo negro, banda carmesí en
 * diagonal y un filete dorado entre los dos. Cada capa se mueve a distinta
 * velocidad al bajar (parallax por scroll: funciona también en celular) y
 * con el ratón en computadora. Al seguir bajando se abre la ventana con la
 * foto o el video de portada.
 */
const FULL = "inset(0% 0% 0% 0% round 0px)";
const SMALL = "inset(68% 5% 6% 60% round 20px)";
const SMALL_MOBILE = "inset(80% 6% 4% 6% round 16px)";

function Escudo({ className = "" }) {
  const [ok, setOk] = useState(true);
  return (
    <img
      src={ok ? IMAGENES.logo : "/imagenes/escudo.svg"}
      onError={() => setOk(false)}
      fetchpriority="high"
      decoding="async"
      alt=""
      aria-hidden
      draggable="false"
      className={className}
    />
  );
}

export default function Hero() {
  const reducido = prefersReducedMotion();
  const root = useRef(null);
  const mouse = useRef([]);
  const addMouse = (el) => {
    if (el && !mouse.current.includes(el)) mouse.current.push(el);
  };

  /* Ratón (solo computadora). Usa la propiedad `translate`, así no choca
     con las transformaciones del scroll que hace GSAP. */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return usePointerWhenVisible(el, (cx, cy) => {
      mouse.current.forEach((l) => {
        const d = parseFloat(l.dataset.depth || 0);
        l.style.translate = `${-cx * d}px ${-cy * d}px`;
      });
    });
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set("#hero-frame", { clipPath: FULL });
        gsap.set("#frame-text", { opacity: 1 });
        return;
      }
      const movil = window.innerWidth < 760;
      gsap.set("#hero-frame", { clipPath: movil ? SMALL_MOBILE : SMALL });
      gsap.set("#hero-video", { scale: 1.18 });
      gsap.set("#frame-text", { opacity: 0 });

      /* Entrada: una sola secuencia al cargar */
      gsap
        .timeline({ delay: 1.1 })
        .from("#hero-banda", { yPercent: 25, duration: 1.4, ease: "expo.out" }, 0)
        .from("#hero-filete", { yPercent: 25, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.05)
        .from("#hero-escudo", { y: 70, opacity: 0, scale: 0.9, duration: 1.5, ease: "expo.out" }, 0.1)
        .from(".hero-in", { y: 30, opacity: 0, duration: 1, stagger: 0.08, ease: "expo.out" }, 0.25);

      /* Parallax por scroll: cada capa a su velocidad */
      gsap
        .timeline({
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        })
        .to("#hero-banda", { yPercent: -26, ease: "none", duration: 1 }, 0)
        .to("#hero-filete", { yPercent: -40, ease: "none", duration: 1 }, 0)
        .to("#hero-escudo", { yPercent: -45, rotate: -5, scale: 0.82, ease: "none", duration: 1 }, 0)
        .to("#hero-marca", { yPercent: 35, ease: "none", duration: 1 }, 0)
        .to("#hero-content", { yPercent: -24, opacity: 0, ease: "power1.in", duration: 0.3 }, 0)
        .to("#hero-frame", { clipPath: FULL, ease: "power1.inOut", duration: 1 }, 0)
        .to("#hero-video", { scale: 1, ease: "power1.inOut", duration: 1 }, 0)
        .to("#scroll-hint", { opacity: 0, duration: 0.1 }, 0)
        .fromTo("#frame-text", { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: "power2.out", duration: 0.18 }, 0.82);
    },
    { scope: root }
  );

  const lema = [TEXTOS.hero.lema, TEXTOS.hero.lemaSub].filter(Boolean).join(" ");

  return (
    <div id="hero-scroll" ref={root} className="relative h-[220vh]">
      <section className="sticky top-0 h-svh overflow-hidden bg-ink">
        {/* ---------- llenado del escudo ---------- */}
        <div aria-hidden className="absolute inset-0">
          {/* monograma gigante, casi invisible, que baja más lento */}
          <div
            id="hero-marca"
            className="absolute -left-[3%] top-[4%] select-none font-display text-[52vw] font-semibold italic leading-none text-white/[.04] lg:text-[30vw]"
          >
            CB
          </div>

          <div ref={addMouse} data-depth="8" className="absolute -inset-[6%]">
            <div
              id="hero-filete"
              className="absolute -inset-x-[10%] top-[calc(56%-12px)] h-[80%] lg:top-[calc(44%-14px)]"
              style={{
                clipPath: "polygon(0 0, 100% 30%, 100% calc(30% + 6px), 0 6px)",
                background: "linear-gradient(90deg,#B8922A,#F0C96A 50%,#C9A84C)",
              }}
            />
            <div
              id="hero-banda"
              className="absolute -inset-x-[10%] top-[56%] h-[80%] bg-[linear-gradient(160deg,#9B1626,#D9242D_80%)] lg:top-[44%]"
              style={{ clipPath: "polygon(0 0, 100% 30%, 100% 100%, 0 100%)" }}
            />
          </div>

          {/* escudo: la capa más cercana */}
          <div
            id="hero-escudo"
            ref={addMouse}
            data-depth="22"
            className="absolute right-[4vw] top-[17vh] w-[30vw] max-w-[300px] sm:top-[14vh] sm:w-[34vw] lg:right-[7%] lg:top-[max(96px,11vh)] lg:w-[min(26vw,46vh)] lg:max-w-[430px]"
          >
            <Escudo className="w-full drop-shadow-[0_40px_60px_rgba(0,0,0,.55)]" />
          </div>
        </div>

        {/* ---------- ventana con la foto o el video de portada ---------- */}
        <div id="hero-frame" className="absolute inset-0 z-[3] overflow-hidden bg-[linear-gradient(135deg,#9B1626,#0D0D0D)]">
          <video
            id="hero-video"
            className="absolute inset-0 h-full w-full object-cover will-change-transform"
            src={IMAGENES.portadaVideo}
            poster={IMAGENES.portada}
            autoPlay={!reducido}
            loop
            muted
            playsInline
            preload="metadata"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,13,13,.1),rgba(13,13,13,.05)_40%,rgba(13,13,13,.75))]" />
          <div id="frame-text" className="absolute inset-x-0 bottom-0 pb-[clamp(28px,7vh,80px)]">
            <div className="wrap">
              <p className="m-0 font-display text-[clamp(1.1rem,2vw,1.5rem)] italic text-fb-sky">{lema}</p>
              <h2 className="display mt-3 max-w-[16ch] text-[clamp(2.2rem,6vw,5.4rem)] drop-shadow-[0_4px_30px_rgba(0,0,0,.6)]">
                {TEXTOS.hero.titulo}
              </h2>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(240,201,106,.4)]" />
        </div>

        {/* ---------- texto ---------- */}
        <div id="hero-content" className="absolute inset-0 z-[4] flex flex-col justify-start pb-6 pt-[max(96px,15vh)] lg:justify-center lg:pb-[72px] lg:pt-[96px]">
          <div className="wrap">
            <p className="hero-in m-0 text-[clamp(.95rem,1.3vw,1.15rem)] font-semibold text-fb-sky">
              Colegio Particular Mixto
            </p>
            <h1 className="hero-in m-0 mt-2 font-display text-[clamp(2.8rem,min(11vw,15vh),9.5rem)] font-semibold leading-[1] tracking-[0] text-white drop-shadow-[0_6px_40px_rgba(0,0,0,.5)]">
              Charles
              <br />
              Babbage
            </h1>
            <p className="hero-in m-0 mt-[min(20px,2.4vh)] max-w-[26ch] font-display text-[clamp(1.1rem,min(2.1vw,3.4vh),1.75rem)] italic leading-snug text-white">
              {lema}
            </p>
            <p className="hero-in m-0 mt-[min(16px,2vh)] max-w-[42ch] text-[clamp(.95rem,1.15vw,1.08rem)] leading-relaxed text-white/80">
              {TEXTOS.hero.texto}
            </p>
            <div className="hero-in mt-[min(28px,3.4vh)] flex flex-wrap gap-3">
              <Button href={ENLACES.sistema} variant="orange">
                Ingresar al Sistema Académico
              </Button>
              <Button href={ENLACES.inscripciones} variant="ghost" target="_blank" rel="noopener">
                Inscripciones abiertas
              </Button>
            </div>
          </div>
        </div>

        <div
          id="scroll-hint"
          className="absolute bottom-5 left-[5vw] z-[5] hidden items-center gap-3 text-[.85rem] text-white/70 lg:flex [@media(max-height:780px)]:!hidden"
        >
          <i className="block h-px w-10 bg-fb-sky" />
          Baja para conocer el colegio
        </div>
      </section>
    </div>
  );
}
