import { getVencedoresMesAnterior } from "@/lib/data/moedas";

const MEDALHA = ["🥇", "🥈", "🥉"];

/** Anúncio dos vencedores da Guilda do mês que acabou. Aparece sozinho a partir do dia 4 do mês seguinte (quando o
 * resultado já não muda) e some quando não houver prêmio cadastrado para aquele mês. */
export default async function VencedoresMesAnterior({ className = "" }: { className?: string }) {
  const r = await getVencedoresMesAnterior();
  if (!r) return null;
  return (
    <section aria-label={`Vencedores da Guilda em ${r.mes}`} className={`rounded-2xl border border-note-border bg-note-bg p-4 text-note-text ${className}`}>
      <p className="text-[13.5px] font-extrabold">🏆 Vencedores da Guilda em {r.mes}</p>
      <ul className="mt-1.5 flex flex-col gap-1 text-[13.5px]">
        {r.vencedores.map((v) => (
          <li key={v.posicao}>
            {MEDALHA[v.posicao - 1] ?? `${v.posicao}º`} <b>{v.nome}</b> ficou em {v.posicao}º lugar e ganhou {v.premio}.
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[12px] opacity-80">Parabéns! Nesse mês tem novas missões e um novo prêmio esperando por você.</p>
    </section>
  );
}
