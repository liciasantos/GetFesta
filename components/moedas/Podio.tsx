import Moeda from "@/components/moedas/Moeda";

type Item = { usuarioId: string; nome: string; total: number; posicao: number };

const INICIAL = (nome: string) => nome.trim().charAt(0).toUpperCase() || "?";

/** Pódio dos 3 primeiros da temporada: só inicial e nome (sem foto nem contato). */
export default function Podio({ top3, meuId }: { top3: Item[]; meuId: string }) {
  if (top3.length === 0) return null;
  // ordem visual: 2º, 1º, 3º
  const ordem = [top3[1], top3[0], top3[2]];
  const estilo = {
    1: { anel: "border-[#f5b82e]", bloco: "bg-[#f5b82e] h-20", num: "text-[#5a4300]" },
    2: { anel: "border-[#7c6cf0]", bloco: "bg-[#6d5ce7] h-14", num: "text-white" },
    3: { anel: "border-[#ee7a2c]", bloco: "bg-[#ee7a2c] h-10", num: "text-white" },
  } as const;

  return (
    <div className="grid grid-cols-3 items-end gap-2 rounded-xl bg-surface-alt px-3 pt-5">
      {ordem.map((p, i) => {
        if (!p) return <div key={i} />;
        const e = estilo[p.posicao as 1 | 2 | 3];
        const voce = p.usuarioId === meuId;
        return (
          <div key={p.usuarioId} className="flex min-w-0 flex-col items-center text-center">
            <div className="relative">
              {p.posicao === 1 && (
                <svg viewBox="0 0 24 16" className="absolute -top-4 left-1/2 h-4 w-6 -translate-x-1/2" aria-hidden>
                  <path d="m2 14 2-9 5 5 3-8 3 8 5-5 2 9Z" fill="#f5b82e" stroke="#b97a06" strokeWidth="1" strokeLinejoin="round" />
                </svg>
              )}
              <span
                className={`flex items-center justify-center rounded-full border-[3px] bg-white font-extrabold text-text ${e.anel} ${
                  p.posicao === 1 ? "h-16 w-16 text-[24px]" : "h-12 w-12 text-[18px]"
                }`}
              >
                {INICIAL(p.nome)}
              </span>
            </div>
            <p className="mt-1.5 w-full truncate text-[12.5px] font-bold">
              {p.nome}
              {voce && <span className="ml-1 rounded bg-accent-soft px-1 text-[9.5px] font-extrabold uppercase text-accent-dark">você</span>}
            </p>
            <p className="flex items-center gap-1 text-[13px] font-extrabold text-[#b9700a]">
              <Moeda className="h-3.5 w-3.5" /> {p.total}
            </p>
            <div className={`mt-2 flex w-full items-start justify-center rounded-t-lg pt-1.5 text-[18px] font-extrabold ${e.bloco} ${e.num}`}>{p.posicao}</div>
          </div>
        );
      })}
    </div>
  );
}
