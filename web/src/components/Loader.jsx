import { useEffect, useState } from "react";
import { IMAGENES } from "../data/content";
import { prefersReducedMotion } from "../lib/hooks";

/* Se muestra una sola vez por carga y nunca con "reducir movimiento". */
let mostrado = false;

export default function Loader() {
  const [saltar] = useState(() => mostrado || prefersReducedMotion());
  const [gone, setGone] = useState(false);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    mostrado = true;
    const t = setTimeout(() => setGone(true), 1150);
    return () => clearTimeout(t);
  }, []);

  if (saltar) return null;

  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[9999] grid place-items-center bg-ink transition-[opacity,visibility] duration-700 ease-soft ${
        gone ? "invisible opacity-0" : "visible opacity-100"
      }`}
    >
      <div className="flex flex-col items-center">
        <img
          src={ok ? IMAGENES.logo : "/imagenes/escudo.svg"}
          onError={() => setOk(false)}
          alt=""
          className="h-[104px] w-[86px] object-contain"
          style={{
            animation: "pop .8s cubic-bezier(.16,1,.3,1) .05s forwards",
            transform: "translateY(26px) scale(.6)",
            opacity: 0,
          }}
        />
        <p className="mt-[22px] text-center font-display text-[1.25rem] text-white/80">Charles Babbage</p>
      </div>
      <style>{`@keyframes pop{to{transform:none;opacity:1}}`}</style>
    </div>
  );
}
