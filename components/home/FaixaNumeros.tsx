"use client";

import { useEffect, useRef } from "react";
import type { NumerosSite } from "@/lib/data/numeros";

const DURACAO_MS = 1400;

function Contador({ valor, rotulo }: { valor: number; rotulo: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const numeroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const numero = numeroRef.current;
    if (!el || !numero) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    let raf = 0;
    // o número vem completo do servidor; só quem pode ver a animação volta a 0 (direto no DOM, sem re-render)
    numero.textContent = "0";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const ini = performance.now();
        const passo = (agora: number) => {
          const t = Math.min(1, (agora - ini) / DURACAO_MS);
          const suave = 1 - Math.pow(1 - t, 3); // desacelera no fim
          numero.textContent = Math.round(valor * suave).toLocaleString("pt-BR");
          if (t < 1) raf = requestAnimationFrame(passo);
        };
        raf = requestAnimationFrame(passo);
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [valor]);

  return (
    <div ref={ref} className="text-center">
      <div ref={numeroRef} className="font-display text-4xl font-extrabold tabular-nums tracking-tight text-white sm:text-5xl">
        {valor.toLocaleString("pt-BR")}
      </div>
      <div className="mt-1 text-[12px] font-bold uppercase tracking-[0.12em] text-white/60">{rotulo}</div>
    </div>
  );
}

/** Faixa escura com os números da plataforma, que contam de 0 até o valor
 * quando entram na tela (com "reduzir movimento", aparecem direto). */
export default function FaixaNumeros({ numeros }: { numeros: NumerosSite }) {
  return (
    <section className="bg-[#1f2933] px-6 py-10 sm:py-12" aria-label="A GetFesta em números">
      <div className="mx-auto grid max-w-4xl grid-cols-3 gap-4 divide-x divide-white/15">
        <Contador valor={numeros.empresas} rotulo={numeros.empresas === 1 ? "Empresa" : "Empresas"} />
        <Contador valor={numeros.profissionais} rotulo={numeros.profissionais === 1 ? "Profissional" : "Profissionais"} />
        <Contador valor={numeros.estados} rotulo={numeros.estados === 1 ? "Estado" : "Estados"} />
      </div>
    </section>
  );
}
