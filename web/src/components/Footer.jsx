import Logo from "./Logo";
import { CONTACTO, ENLACES, TEXTOS } from "../data/content";

const columnas = () => [
  {
    title: "Colegio",
    links: [
      { t: "Nuestro colegio", h: "#nosotros" },
      { t: "Misión y visión", h: "#filosofia" },
      { t: "Cursos", h: "#ruta" },
      { t: "Reconocimientos", h: "#trayectoria" },
    ],
  },
  {
    title: "Servicios",
    links: [
      { t: "Admisiones", h: "#instituciones" },
      { t: "Matrículas en línea ↗", h: ENLACES.matriculas, ext: true },
      { t: "Malla curricular ↗", h: ENLACES.malla, ext: true },
      { t: "Consejería (DECE)", h: "#ecosistema" },
    ],
  },
  {
    title: "Plataformas",
    links: [
      { t: "Sistema Académico ↗", h: ENLACES.sistema, ext: true },
      { t: "Aula Virtual ↗", h: ENLACES.aulaVirtual, ext: true },
      { t: "Preguntas frecuentes", h: "#faq" },
    ],
  },
  {
    title: "Contacto",
    links: [
      { t: CONTACTO.telefono, h: CONTACTO.tel },
      { t: "WhatsApp", h: CONTACTO.whatsapp, ext: true },
      { t: "Facebook", h: ENLACES.facebook, ext: true },
      { t: "Instagram", h: ENLACES.instagram, ext: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink pb-9 pt-[70px]">
      <div className="wrap">
        <div className="grid gap-9 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="m-0 mt-[18px] max-w-[34ch] text-[.92rem] text-white/60">
              {TEXTOS.pie.descripcion}
              <br />
              {CONTACTO.direccion}
              <br />
              <a href={`mailto:${CONTACTO.correo}`} className="hover:text-fb-sky">{CONTACTO.correo}</a>
            </p>
          </div>
          {columnas().map((c) => (
            <div key={c.title}>
              <h5 className="m-0 mb-4 font-mono text-[.64rem] font-medium tracking-[.02em] text-white/45">
                {c.title}
              </h5>
              <ul className="m-0 grid list-none gap-[9px] p-0">
                {c.links.map((l) => (
                  <li key={l.t}>
                    <a
                      href={l.h}
                      {...(l.ext ? { target: "_blank", rel: "noopener" } : {})}
                      className="text-[.92rem] text-white/75 hover:text-fb-sky"
                    >
                      {l.t}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-white/10 pt-[22px] font-mono text-[.64rem] tracking-[.02em] text-white/40">
          <span>© {new Date().getFullYear()} Colegio Particular Charles Babbage · Sangolquí, Ecuador</span>
          <span>{TEXTOS.pie.credito}</span>
        </div>
      </div>
    </footer>
  );
}
