import { useEffect, useRef, useState } from "react";
import { clamp } from "../lib/hooks";

/* ¿El navegador hace parallax nativo con CSS (scroll-driven animations)? */
const NATIVO =
  typeof CSS !== "undefined" &&
  CSS.supports?.("(animation-timeline: view()) and (animation-range: entry)");

/**
 * Imagen con parallax vertical al hacer scroll.
 * - Navegadores modernos: CSS `animation-timeline: view()` (fuera del hilo principal, suave en celular).
 * - Resto: respaldo con requestAnimationFrame solo mientras la imagen está en pantalla.
 * - Con "reducir movimiento" activado en el sistema, la imagen queda quieta.
 * - Si la imagen no carga, queda el fondo del escudo (sin hueco roto).
 */
export default function ImageParallax({
  src,
  alt,
  speed = 0.18,
  className = "",
  imgClassName = "",
  overlay = true,
  children,
}) {
  const frame = useRef(null);
  const img = useRef(null);
  const [roto, setRoto] = useState(false);

  useEffect(() => {
    if (NATIVO) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const f = frame.current;
    const i = img.current;
    if (!f || !i) return;
    let raf = null;
    let visible = false;

    const update = () => {
      raf = null;
      const r = f.getBoundingClientRect();
      const prog = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1) - 0.5;
      i.style.transform = `translate3d(0, ${prog * speed * 100}%, 0)`;
    };
    const onScroll = () => {
      if (visible && raf === null) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) onScroll();
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(f);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed]);

  return (
    <div ref={frame} className={`bg-escudo relative overflow-clip ${className}`}>
      {!roto && (
        <img
          ref={img}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setRoto(true)}
          style={{ "--px": `${speed * 50}%` }}
          className={`parallax-img absolute left-0 top-[-15%] h-[130%] w-full object-cover ${imgClassName}`}
        />
      )}
      {overlay && (
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,8,9,.15),rgba(12,8,9,.7))]" />
      )}
      {children}
    </div>
  );
}
