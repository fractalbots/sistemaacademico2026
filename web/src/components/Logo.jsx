import { useState } from "react";
import { IMAGENES } from "../data/content";

/**
 * Logo del colegio: escudo + nombre.
 * Usa  public/imagenes/logo.png  (o el que suba el admin en el panel).
 * Si no existe, muestra el escudo dibujado  public/imagenes/escudo.svg.
 */
export default function Logo({ dark = false, className = "" }) {
  const [ok, setOk] = useState(true);
  return (
    <a
      href="#top"
      className={`flex items-center gap-2 sm:gap-3 leading-none ${className}`}
      aria-label="Colegio Particular Charles Babbage, inicio"
    >
      <img
        src={ok ? IMAGENES.logo : "/imagenes/escudo.svg"}
        onError={() => setOk(false)}
        alt=""
        className="h-[38px] w-[38px] flex-none object-contain sm:h-[52px] sm:w-[52px]"
      />
      <span className="flex flex-col">
        <span className={`hidden text-[.72rem] font-semibold sm:block tracking-[.04em] ${dark ? "text-ink/60" : "text-fb-sky"}`}>
          Colegio Particular
        </span>
        <span
          className={`whitespace-nowrap font-display text-[1rem] max-[380px]:text-[.86rem] sm:mt-[4px] sm:text-[1.28rem] font-semibold tracking-[.005em] ${
            dark ? "text-ink" : "text-white"
          }`}
        >
          Charles Babbage
        </span>
      </span>
    </a>
  );
}
