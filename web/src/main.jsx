import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { cargarContenido, hayCache } from "./lib/contenido";

/* La web ya no espera a Supabase para aparecer:
   - Si el navegador tiene una copia guardada, sale al instante con ella.
   - En la primera visita espera como máximo 1,2 s; si no llega, sale con los textos por defecto.
   Cuando llega contenido nuevo y la persona sigue arriba de la página, se actualiza sin recargar. */
const root = ReactDOM.createRoot(document.getElementById("root"));
let version = 0;
let pintado = false;
const pintar = () => {
  pintado = true;
  root.render(
    <React.StrictMode>
      <App key={version} />
    </React.StrictMode>
  );
};

const conCache = hayCache();
const carga = cargarContenido().catch(() => false);

if (conCache) pintar();
else Promise.race([carga, new Promise((r) => setTimeout(r, 1200))]).then(() => pintar());

carga.then((cambio) => {
  if (pintado && cambio && window.scrollY < 80) {
    version += 1;
    pintar();
  } else if (!pintado) pintar();
});
