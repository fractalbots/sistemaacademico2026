import { aplicarContenido } from "../data/content";

const CACHE = "cb-web-contenido";

/**
 * Lee la tabla web_contenido de Supabase (solo lectura pública) y aplica
 * lo que el administrador haya guardado. La última versión se guarda en el
 * navegador para que la siguiente visita salga al instante.
 */
export function hayCache() {
  try {
    return !!localStorage.getItem(CACHE);
  } catch (e) {
    return false;
  }
}

/* Devuelve true si llegó contenido distinto al que ya estaba en caché. */
export async function cargarContenido() {
  const cfg = window.CB_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return false;
  let previo = null;

  try {
    previo = localStorage.getItem(CACHE);
    const guardado = JSON.parse(previo || "null");
    if (guardado) aplicarContenido(guardado);
  } catch (e) {
    /* caché dañada: se ignora */
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(`${cfg.supabaseUrl}/rest/v1/web_contenido?select=seccion,datos`, {
      headers: { apikey: cfg.supabaseKey, Authorization: `Bearer ${cfg.supabaseKey}` },
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!r.ok) return false;
    const filas = await r.json();
    const secciones = {};
    (filas || []).forEach((f) => {
      if (f && f.seccion) secciones[f.seccion] = f.datos;
    });
    aplicarContenido(secciones);
    const nuevo = JSON.stringify(secciones);
    try {
      localStorage.setItem(CACHE, nuevo);
    } catch (e) {
      /* sin espacio: no pasa nada */
    }
    return nuevo !== previo;
  } catch (e) {
    /* sin conexión o tabla aún no creada: se usan los textos por defecto */
    return false;
  } finally {
    clearTimeout(t);
  }
}
