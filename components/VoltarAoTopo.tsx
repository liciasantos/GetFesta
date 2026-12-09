"use client";

import { useEffect, useState } from "react";

/** Seta flutuante que leva de volta ao topo. Aparece depois de rolar um pouco
 * e some no topo. No celular sobe acima da barra de ícones fixa quando ela
 * existe (regra .voltar-topo em globals.css). */
export default function VoltarAoTopo() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const atualizar = () => setVisivel(window.scrollY > 700);
    window.addEventListener("scroll", atualizar, { passive: true });
    return () => window.removeEventListener("scroll", atualizar);
  }, []);

  function voltar() {
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduzir ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      onClick={voltar}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      tabIndex={visivel ? 0 : -1}
      aria-hidden={!visivel}
      className={`voltar-topo fixed right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-accent-dark shadow-[0_10px_24px_-10px_rgba(31,41,51,.45)] transition-[opacity,transform] duration-200 ease-[var(--ease-out)] active:scale-95 ${
        visivel ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  );
}
