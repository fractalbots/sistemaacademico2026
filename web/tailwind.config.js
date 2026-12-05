/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        /* ───────── COLORES DEL COLEGIO (cámbialos aquí y se actualiza toda la web) ─────────
           Granate y dorado institucionales, sobre un fondo casi negro.
           Los nombres internos (cyan, green…) se mantienen para no tocar los componentes. */
        ink: { DEFAULT: "#0D0D0D", 900: "#161213", 800: "#211B1C" },   // negro del escudo   // fondos oscuros
        paper: { DEFAULT: "#EEECEA", 100: "#F7F6F4" },                    // fondos claros                    // fondos claros (marfil)
        fb: {
          cyan: "#C41E36",   // carmesí vivo del escudo
          green: "#D4A942",  // dorado
          purple: "#9B1626", // carmesí del escudo
          orange: "#B8922A", // dorado viejo (botón principal)
          sky: "#F0C96A",    // dorado claro (resaltados)
        },
      },
      fontFamily: {
        display: ['"Fraunces"', "Georgia", "serif"],        // títulos: serif institucional
        body: ['"Manrope"', "system-ui", "sans-serif"],       // texto
        mono: ['"Manrope"', "system-ui", "sans-serif"],       // etiquetas (misma familia del texto)
      },
      transitionTimingFunction: {
        soft: "cubic-bezier(.16,1,.3,1)",
      },
      keyframes: {
        slide: { to: { transform: "translateX(-50%)" } },
        spin46: { to: { transform: "rotate(360deg)" } },
        pop: { to: { transform: "none", opacity: "1" } },
      },
      animation: {
        slide: "slide 34s linear infinite",
        ringA: "spin46 46s linear infinite",
        ringB: "spin46 68s linear infinite reverse",
      },
    },
  },
  plugins: [],
};
