"use client";

import { useEffect, useRef, useState } from "react";
import Moeda from "@/components/moedas/Moeda";
import { concluirLeituraArtigo, iniciarLeituraArtigo } from "@/lib/actions/moedas";
import { LIMITES } from "@/lib/moedas";
import { toast } from "@/lib/toast";

type Fase = "carregando" | "lendo" | "pagando" | "ganhou" | "fim";

/** Pop-up pequeno do artigo: conta o tempo de leitura (só com a aba aberta e a pessoa ativa)
 * e a rolagem. Passou de 1 minuto e de 70% do artigo, ganha 1 moeda. O servidor confere de
 * novo o tempo (token assinado), então mexer na tela não adianta. Só aparece para quem participa. */
export default function LeituraMoeda({ slug }: { slug: string }) {
  const [fase, setFase] = useState<Fase>("carregando");
  const [segundos, setSegundos] = useState(0);
  const [rolagem, setRolagem] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [fechado, setFechado] = useState(false);
  const token = useRef<string | null>(null);
  const ultimaAtividade = useRef(0);
  const maxRolagem = useRef(0);
  const acumulado = useRef(0);

  // 1) pede ao servidor para abrir a leitura (visitante e quem já ganhou não veem o pop-up)
  useEffect(() => {
    let ativo = true;
    iniciarLeituraArtigo(slug)
      .then((r) => {
        if (!ativo) return;
        if (r.estado === "ok" && r.token) {
          token.current = r.token;
          setFase("lendo");
        } else setFase("fim");
      })
      .catch(() => ativo && setFase("fim"));
    return () => {
      ativo = false;
    };
  }, [slug]);

  // 2) conta o tempo e a rolagem
  useEffect(() => {
    if (fase !== "lendo") return;
    ultimaAtividade.current = Date.now();
    const marcar = () => {
      ultimaAtividade.current = Date.now();
    };
    const eventos = ["scroll", "mousemove", "touchstart", "touchmove", "keydown", "click"] as const;
    eventos.forEach((e) => window.addEventListener(e, marcar, { passive: true }));

    const medirRolagem = () => {
      const art = document.querySelector("article");
      if (!art) return;
      const r = art.getBoundingClientRect();
      const total = r.height;
      const visto = Math.min(total, Math.max(0, window.innerHeight - r.top));
      const prog = total > 0 ? visto / total : 0;
      if (prog > maxRolagem.current) {
        maxRolagem.current = prog;
        setRolagem(prog);
      }
    };
    medirRolagem();
    window.addEventListener("scroll", medirRolagem, { passive: true });

    let anterior = Date.now();
    const timer = window.setInterval(() => {
      const agora = Date.now();
      const passou = agora - anterior;
      anterior = agora;
      const ativo = document.visibilityState === "visible" && agora - ultimaAtividade.current < 45_000;
      setPausado(!ativo);
      if (ativo) {
        acumulado.current += Math.min(passou, 1000);
        setSegundos(Math.floor(acumulado.current / 1000));
      }
    }, 500);

    return () => {
      eventos.forEach((e) => window.removeEventListener(e, marcar));
      window.removeEventListener("scroll", medirRolagem);
      window.clearInterval(timer);
    };
  }, [fase]);

  // 3) bateu as duas metas: pede a moeda
  const pronto = segundos >= LIMITES.leituraSegundos && rolagem >= LIMITES.leituraRolagemMinima;
  useEffect(() => {
    if (fase !== "lendo" || !pronto || !token.current) return;
    setFase("pagando");
    concluirLeituraArtigo(slug, token.current, maxRolagem.current)
      .then((r) => {
        if (r.ganhou > 0) {
          setFase("ganhou");
          toast(`+${r.ganhou} moeda GetFesta por ler o artigo!`);
          window.setTimeout(() => setFase("fim"), 6000);
        } else {
          if (r.limite) toast("Você já ganhou todas as moedas de blog de hoje. Volte amanhã!");
          setFase("fim");
        }
      })
      .catch(() => setFase("fim"));
  }, [fase, pronto, slug]);

  if (fase === "carregando" || fase === "fim" || fechado) return null;

  const pctTempo = Math.min(1, segundos / LIMITES.leituraSegundos);
  const pctRolagem = Math.min(1, rolagem / LIMITES.leituraRolagemMinima);
  const dica = pausado
    ? "Pausado: volte para a página e role."
    : segundos >= LIMITES.leituraSegundos
      ? "Role até o fim do artigo."
      : rolagem >= LIMITES.leituraRolagemMinima
        ? "Continue lendo..."
        : "Leia e role a página.";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+88px)] left-3 z-40 w-[230px] rounded-xl border border-border bg-surface p-3 shadow-card lg:bottom-5"
    >
      <button
        type="button"
        onClick={() => setFechado(true)}
        aria-label="Esconder contador de leitura"
        className="absolute right-1.5 top-1.5 h-6 w-6 rounded-md text-[15px] leading-none text-muted hover:bg-surface-alt"
      >
        ×
      </button>
      {fase === "ganhou" ? (
        <div className="flex items-center gap-2">
          <Moeda className="h-8 w-8" />
          <p className="text-[13px] font-extrabold">+1 moeda! Boa leitura.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 pr-5">
            <Moeda className="h-6 w-6 shrink-0" />
            <p className="text-[12.5px] font-extrabold leading-tight">Leia e ganhe 1 moeda</p>
          </div>
          <div className="mt-2.5 flex flex-col gap-2">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-muted">
                <span>Tempo</span>
                <span>
                  {Math.min(segundos, LIMITES.leituraSegundos)}s / {LIMITES.leituraSegundos}s
                </span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-surface-alt">
                <div className="h-full origin-left rounded-full bg-accent-strong transition-transform duration-300 ease-linear motion-reduce:transition-none" style={{ transform: `scaleX(${pctTempo})` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-bold text-muted">
                <span>Rolagem</span>
                <span>{Math.round(pctRolagem * 100)}%</span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-surface-alt">
                <div className="h-full origin-left rounded-full bg-ok transition-transform duration-300 ease-linear motion-reduce:transition-none" style={{ transform: `scaleX(${pctRolagem})` }} />
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">{dica}</p>
        </>
      )}
    </div>
  );
}
