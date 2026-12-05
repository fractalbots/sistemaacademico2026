import { useEffect, useMemo, useRef } from "react";
import { usePointerWhenVisible } from "../lib/pointer";

/**
 * Campo de átomos/burbujas de fondo.
 * Se genera con posiciones deterministas y se mantiene en la periferia:
 * una máscara radial vacía el centro para que NUNCA compita con el texto.
 */
const COLORS = ["#D4A942", "#F0C96A", "#C9A84C", "#D9242D"];

// PRNG con semilla fija: mismas posiciones en cada render, sin saltos.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function useNodes(count, seed) {
  return useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, (_, i) => {
      // Reparte en anillo: evita el centro por construcción, no solo por máscara.
      const angle = r() * Math.PI * 2;
      const radius = 0.30 + r() * 0.24;
      return {
        id: i,
        x: 50 + Math.cos(angle) * radius * 100,
        y: 50 + Math.sin(angle) * radius * 78,
        size: 3 + r() * 9,
        color: COLORS[Math.floor(r() * COLORS.length)],
        dur: 9 + r() * 14,
        delay: -r() * 14,
        drift: 8 + r() * 22,
        ring: r() > 0.8,
      };
    });
  }, [count, seed]);
}

export default function Particles({ count = 26, seed = 7, depth = 16, className = "" }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return usePointerWhenVisible(el, (cx, cy) => {
      el.style.transform = `translate3d(${-cx * depth}px, ${-cy * depth}px, 0)`;
    });
  }, [depth]);

  const nodes = useNodes(count, seed);

  return (
    <div
      ref={root}
      aria-hidden
      className={`pointer-events-none absolute -inset-[10%] overflow-hidden ${className}`}
      style={{
        maskImage:
          "radial-gradient(ellipse 46% 42% at 50% 50%, transparent 40%, #000 78%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 46% 42% at 50% 50%, transparent 40%, #000 78%)",
      }}
    >
      {nodes.map((n) => (
        <span
          key={n.id}
          className="absolute block rounded-full"
          style={{
            left: `${n.x}%`,
            top: `${n.y}%`,
            width: n.size,
            height: n.size,
            background: n.ring ? "transparent" : n.color,
            border: n.ring ? `1px solid ${n.color}` : "none",
            opacity: n.ring ? 0.5 : 0.32,
            boxShadow: n.ring ? "none" : `0 0 ${n.size}px ${n.color}`,
            animation: `floatNode ${n.dur}s ease-in-out ${n.delay}s infinite`,
            "--drift": `${n.drift}px`,
          }}
        />
      ))}

      <style>{`
        @keyframes floatNode {
          0%,100% { transform: translate3d(0,0,0) }
          50%     { transform: translate3d(var(--drift), calc(var(--drift) * -0.8), 0) }
        }
      `}</style>
    </div>
  );
}
