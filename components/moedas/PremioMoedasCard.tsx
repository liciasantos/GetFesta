import Link from "next/link";
import Moeda from "@/components/moedas/Moeda";
import EmblemaNivel from "@/components/moedas/EmblemaNivel";
import { getResumoMoedas } from "@/lib/data/moedas";
import VencedoresMesAnterior from "@/components/moedas/VencedoresMesAnterior";
import { NOME_GUILDA, PREMIOS_TRIMESTRE, nivelPorMoedas, premioDoMes, tituloDaPosicao } from "@/lib/moedas";

/** Destaque da Guilda GetFesta no topo da área logada (empresa, profissional e cliente):
 * recompensa da temporada, nível com barra de progresso, moedas e posição. */
export default async function PremioMoedasCard({ usuarioId, semBotao = false }: { usuarioId: string; semBotao?: boolean }) {
  const r = await getResumoMoedas(usuarioId);
  const premio = premioDoMes();
  const dias = r.mes.diasRestantes;
  const nivel = nivelPorMoedas(r.totalGeral);
  const titulo = r.posicaoMes ? tituloDaPosicao(r.posicaoMes) : null;

  return (
    <>
    <VencedoresMesAnterior className="mb-3" />
    <section
      aria-label="Recompensa da temporada"
      className="relative mb-5 overflow-hidden rounded-2xl text-white shadow-[0_18px_40px_-24px_rgba(20,12,40,.7)]"
      style={{ background: "linear-gradient(120deg,#1b1233 0%,#2d1b5c 55%,#5b2a86 100%)" }}
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#f5c542]/20 blur-2xl" />
      {/* furos laterais, como um ingresso */}
      <span aria-hidden className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-bg" />
      <span aria-hidden className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-bg" />

      <div className="relative px-7 py-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#f5c542]">
          {NOME_GUILDA} · {premio ? `Temporada de ${r.mes.rotulo.split(" ")[0]}` : "Temporada"}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
            <Moeda className="h-14 w-14 shrink-0 drop-shadow-[0_6px_14px_rgba(245,184,46,.55)]" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/60">Recompensa da temporada</p>
              <h2 className="text-[18px] font-extrabold leading-tight sm:text-[20px]">
                {premio ? premio.titulo : `${PREMIOS_TRIMESTRE.light} e brindes`}
              </h2>
              <p className="mt-1 text-[12.5px] text-white/75">
                {dias > 0 ? `Faltam ${dias} ${dias === 1 ? "dia" : "dias"} para o fim da temporada.` : "A temporada termina hoje."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-center">
              <p className="text-[26px] font-extrabold leading-none text-[#f5c542]">{r.totalMes}</p>
              <p className="mt-1 text-[11px] font-semibold text-white/70">moedas na temporada</p>
            </div>
            <div className="text-center">
              <p className="text-[26px] font-extrabold leading-none">{r.posicaoMes ? `${r.posicaoMes}º` : "–"}</p>
              <p className="mt-1 text-[11px] font-semibold text-white/70">{titulo ?? "no ranking"}</p>
            </div>
            {!semBotao && (
              <Link
                href="/moedas"
                className="rounded-full bg-[#f5c542] px-5 py-2.5 text-[13.5px] font-extrabold text-[#3b2a00] transition-transform active:scale-[0.97]"
              >
                Aceitar missões
              </Link>
            )}
          </div>
        </div>

        {/* nível e progresso */}
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/[0.07] px-3 py-2.5">
          <EmblemaNivel numero={nivel.atual.numero} cor={nivel.atual.cor} className="h-11 w-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] font-extrabold">
              <span>{nivel.atual.nome}</span>
              <span className="text-[11.5px] font-semibold text-white/65">
                {nivel.proximo ? `faltam ${nivel.faltam} moedas para ${nivel.proximo.nome}` : "nível máximo da guilda"}
              </span>
            </p>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-valuenow={nivel.pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso para o próximo nível"
            >
              <div className="h-full rounded-full" style={{ width: `${nivel.pct}%`, background: `linear-gradient(90deg, ${nivel.atual.cor}, #f5c542)` }} />
            </div>
          </div>
        </div>

        {!semBotao && (
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] font-bold text-white/80">
            <Link href="/moedas#ranking" className="underline decoration-white/30 underline-offset-2 hover:text-white">Ver ranking</Link>
            <Link href="/moedas#extrato" className="underline decoration-white/30 underline-offset-2 hover:text-white">Ver extrato</Link>
            <Link href="/moedas/duvidas" className="underline decoration-white/30 underline-offset-2 hover:text-white">Como funciona</Link>
          </p>
        )}
      </div>
    </section>
    </>
  );
}
