"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/** Barra fina no topo enquanto uma página nova carrega. Liga ao clicar em um
 * link interno e desliga quando o endereço muda. Não bloqueia nada: se o
 * clique não levar a lugar nenhum (nova aba, âncora, download), ela nem liga. */
function Barra() {
  const pathname = usePathname();
  const busca = useSearchParams().toString();
  const [ativa, setAtiva] = useState(false);
  const [largura, setLargura] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const seguranca = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emAndamento = useRef(false);

  function parar() {
    if (timer.current) clearInterval(timer.current);
    if (seguranca.current) clearTimeout(seguranca.current);
    timer.current = null;
    seguranca.current = null;
  }

  // chegou na página nova: completa a barra e some
  useEffect(() => {
    if (!emAndamento.current) return;
    emAndamento.current = false;
    parar();
    const completa = setTimeout(() => setLargura(100), 0);
    const some = setTimeout(() => {
      setAtiva(false);
      setLargura(0);
    }, 260);
    return () => {
      clearTimeout(completa);
      clearTimeout(some);
    };
  }, [pathname, busca]);

  useEffect(() => {
    function aoClicar(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // âncora ou mesma página
      parar();
      emAndamento.current = true;
      setAtiva(true);
      setLargura(12);
      timer.current = setInterval(() => setLargura((l) => (l < 85 ? l + (90 - l) * 0.12 : l)), 250);
      // rede de segurança: nunca deixa a barra presa
      seguranca.current = setTimeout(() => {
        emAndamento.current = false;
        parar();
        setAtiva(false);
        setLargura(0);
      }, 15000);
    }
    document.addEventListener("click", aoClicar, true);
    return () => {
      document.removeEventListener("click", aoClicar, true);
      parar();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
      style={{ opacity: ativa ? 1 : 0, transition: "opacity 200ms ease" }}
    >
      <div
        className="h-full bg-accent-strong motion-reduce:transition-none"
        style={{ width: `${largura}%`, transition: "width 250ms cubic-bezier(0.23, 1, 0.32, 1)" }}
      />
    </div>
  );
}

export default function ProgressoNavegacao() {
  return (
    <Suspense fallback={null}>
      <Barra />
    </Suspense>
  );
}
