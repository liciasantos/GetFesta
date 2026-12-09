"use client";

import { useEffect, useRef } from "react";

/** Contagem até o fim da temporada (meia-noite de Brasília). Escreve direto no
 * DOM a cada segundo, sem estado, pra não re-renderizar a página. */
export default function ContagemRegressiva({ fim, rotulo = "A temporada termina em" }: { fim: string; rotulo?: string }) {
  const refs = useRef<Array<HTMLSpanElement | null>>([]);
  const alvo = new Date(`${fim}T03:00:00Z`).getTime();

  useEffect(() => {
    function atualizar() {
      const resto = Math.max(0, alvo - Date.now());
      const s = Math.floor(resto / 1000);
      const partes = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
      partes.forEach((v, i) => {
        const el = refs.current[i];
        if (el) el.textContent = String(v).padStart(2, "0");
      });
    }
    atualizar();
    const id = window.setInterval(atualizar, 1000);
    return () => window.clearInterval(id);
  }, [alvo]);

  const unidades = ["dias", "horas", "min", "seg"];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-[#efe9ff] px-4 py-3 text-[#3b2a7a]" role="timer" aria-label={rotulo}>
      <span className="text-[12.5px] font-bold">{rotulo}</span>
      <span className="flex items-center gap-2 text-[20px] font-extrabold tabular-nums">
        {unidades.map((u, i) => (
          <span key={u} className="flex items-baseline gap-1">
            <span ref={(el) => { refs.current[i] = el; }} suppressHydrationWarning>--</span>
            <span className="text-[10.5px] font-bold uppercase text-[#6b5bb0]">{u}</span>
          </span>
        ))}
      </span>
    </div>
  );
}
