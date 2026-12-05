/* Genera el SQL con el contenido inicial de la web a partir de src/data/content.js
   Uso:  node scripts/exportar-sql.mjs > contenido-inicial.sql */
import { contenidoPorDefecto, ENLACES } from "../src/data/content.js";

const datos = JSON.parse(JSON.stringify(contenidoPorDefecto()));

/* En las listas, las direcciones conocidas se guardan como {clave} */
const porValor = new Map(Object.entries(ENLACES).map(([k, v]) => [v, `{${k}}`]));
function tokens(v) {
  if (typeof v === "string") return porValor.get(v) || v;
  if (Array.isArray(v)) return v.map(tokens);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tokens(x)]));
  return v;
}
/* Campos solo de diseño: no se guardan, la web los pone sola */
const QUITAR = ["acc", "span", "m", "color", "label"];
function limpiar(v) {
  if (Array.isArray(v)) return v.map(limpiar);
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).filter(([k]) => !QUITAR.includes(k)).map(([k, x]) => [k, limpiar(x)]));
  return v;
}
for (const k of Object.keys(datos)) {
  if (k === "enlaces" || k === "imagenes" || k === "contacto" || k === "textos") continue;
  datos[k] = limpiar(tokens(datos[k]));
}

const q = (s) => "'" + s.replace(/'/g, "''") + "'";
const filas = Object.entries(datos).map(([k, v]) => `  (${q(k)}, ${q(JSON.stringify(v))}::jsonb)`);
process.stdout.write(
  `-- Contenido inicial de la web (no sobrescribe lo que el admin ya haya editado)\n` +
    `insert into public.web_contenido (seccion, datos) values\n${filas.join(",\n")}\n` +
    `on conflict (seccion) do nothing;\n`
);
