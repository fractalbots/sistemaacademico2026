# Web del Colegio Particular Charles Babbage

Misma base que la web de Fractal-Bots (React + Vite + Tailwind + GSAP, con los
efectos parallax), con los colores del escudo (negro, carmesí y dorado).

## 0. Publicar (lo primero)

Hay DOS zips:

- **publicar-web-colegio.zip** → la web YA COMPILADA, lista para subir.
  Descomprímela y arrastra la carpeta a https://app.netlify.com/drop o a
  Vercel Drop. Incluye la web del colegio y, dentro de `/sistema`, el
  Sistema Académico (login, admin, docente, estudiante). Con una sola
  publicación quedan las dos cosas:
  - `https://tu-dominio/` → web del colegio
  - `https://tu-dominio/sistema/login.html` → login del Sistema Académico
- **codigo-web-colegio.zip** → el código fuente, para seguir editando.
  OJO: esta carpeta NO se arrastra a Netlify tal cual (saldría en blanco);
  primero `npm install` y `npm run build`, y se publica la carpeta `dist/`.

Después de publicar, en Supabase → Authentication → URL Configuration pon la
dirección nueva (por ejemplo `https://tu-dominio/sistema/login.html`) para que
funcionen los correos de "olvidé mi contraseña".

Si se actualiza el Sistema Académico, copia sus archivos .html, .js y .css en
`public/sistema/` (código) o en `sistema/` (web compilada).

## 1. El administrador edita la web desde el Sistema Académico

Textos, fotos, noticias, galería, cifras, servicios, cursos, preguntas frecuentes,
contacto y enlaces se cambian en **Sistema Académico → Administrador → 🌐 Página web**
(archivo `admin-web.html` del sistema). Al pulsar **Guardar cambios**, la web
pública lo muestra al recargar. No hay que volver a publicar nada.

Cómo funciona:
- El contenido vive en la tabla `web_contenido` de Supabase (la misma base del
  sistema). La web la lee al abrir; solo el administrador puede modificarla.
- Las fotos que sube el admin van a Storage, carpeta pública `web`. Las fotos
  grandes se reducen solas a 1920 px antes de subirlas.
- Si Supabase no responde, la web sale igual con los textos de
  `src/data/content.js` (y con lo último que ese navegador ya había visto).

**Instalación (una sola vez):** en Supabase → SQL Editor, ejecuta
`03_pagina_web.sql`. Crea la tabla y la carpeta de fotos, y carga el contenido
actual de la web. Al final debe decir `secciones_web = 17`.

### El botón "Sistema Académico"
Se cambia en el panel: **Enlaces y botones → Sistema Académico**. En los botones de
otras secciones se puede escribir `{sistema}` y toman esa misma dirección.
Por defecto apunta a `/sistema/login.html`, el sistema que viene incluido en esta web.
(`public/config.js` solo sirve de respaldo si la base no responde.)

## 2. Fotos que vienen en la carpeta del proyecto

Lo normal es subirlas desde el panel. Si prefieres dejarlas dentro del proyecto,
van en `public/imagenes/` con el mismo nombre (cada carpeta tiene un `LEE-ESTO.txt`):

| Archivo | Dónde aparece | Tamaño |
|---|---|---|
| `imagenes/logo.png` | Escudo: barra superior, portada, pantalla de carga (PNG transparente) | 800×960 |
| `imagenes/escudo.svg` | Escudo dibujado que se usa mientras no exista logo.png | — |
| `imagenes/portada.jpg` | Ventana de la portada + vista previa al compartir | 1920×1080 |
| `imagenes/video/portada.mp4` | (Opcional) video en lugar de la foto de portada | < 3 MB |
| `imagenes/galeria/img1.jpg … img6.jpg` | Carrusel | 4:3 |
| `imagenes/mision.jpg` | Misión y visión | 1200×1500 |
| `imagenes/instalaciones.jpg` | Nuestras instalaciones | 1920×1100 |
| `imagenes/servicios/*.jpg` | Fondos de las tarjetas de Servicios | ≥ 900 px |
| `imagenes/noticias/*.jpg` | Tarjetas de Noticias | 16:10 |

## 3. Colores y diseño (para el programador)

- **Colores**: `tailwind.config.js`, bloque "COLORES DEL COLEGIO" (negro #0D0D0D, carmesí #9B1626/#C41E36, dorado #D4A942/#F0C96A).
- **Letras**: Fraunces (títulos) y Manrope (texto), en `index.html`.
- **Textos por defecto**: `src/data/content.js`. Si cambias ahí los valores por
  defecto, regenera el SQL inicial con `node scripts/exportar-sql.mjs`.
  Ojo: lo que el admin ya guardó en el panel tiene prioridad.
- **Título y descripción para Google**: `index.html`

## 4. Probar y compilar

```bash
npm install
npm run dev      # vista previa en http://localhost:5174
npm run build    # genera la carpeta dist/ lista para publicar
```

## 5. Publicar (cualquiera de estas)

- **Vercel**: sube esta carpeta a un repositorio de GitHub e impórtalo en Vercel.
  Detecta Vite solo (build `npm run build`, salida `dist`).
- **Netlify Drop (sin cuenta de GitHub)**: entra a https://app.netlify.com/drop y
  arrastra la carpeta `dist/`. Ya viene compilada en este zip.
- **Firebase Hosting** (donde está la web antigua): `firebase deploy` desde esta
  carpeta; `firebase.json` ya apunta a `dist/`.

## Mejoras modernas (guía Modern Web Guidance de Google/Chrome)

- **Parallax nativo con CSS** (`animation-timeline: view()`): lo mueve el navegador, sin JavaScript, suave también en celular. En navegadores viejos se usa un respaldo en JavaScript que solo trabaja cuando la imagen está en pantalla.
- **Reducir movimiento**: si el celular o PC tiene activada esa opción, se apagan parallax, cinta, carrusel, pantalla de carga y la reproducción automática del video.
- **Botones de pausa** en la cinta de palabras y en la galería (norma de accesibilidad WCAG 2.2.2).
- **Carga rápida**: la web ya no espera a Supabase; sale al instante con la última copia guardada y se actualiza sola. El escudo de portada carga con prioridad alta; el resto de imágenes, cuando se acercan.
- **A prueba de fallos**: si una foto o video no existe o no carga, se ve el fondo con los colores del escudo en vez de un recuadro roto.
- **Accesibilidad**: enlace "Saltar al contenido", menú móvil anunciado a lectores de pantalla y que se cierra con Escape, galería manejable con teclado.
