import { getReputacaoEmpresa, MINIMO_AVALIACOES_EMPRESA } from "@/lib/data/avaliacoes-empresa";
import { Icon } from "@/components/Icon";

const LINHAS = [
  { chave: "pagou", rotulo: "Pagou em dia" },
  { chave: "briefing", rotulo: "Informações do evento claras" },
  { chave: "respeito", rotulo: "Tratou com respeito" },
  { chave: "horario", rotulo: "Respeitou o horário combinado" },
] as const;

function Estrelas({ nota }: { nota: number }) {
  return (
    <span className="flex gap-0.5 text-[#e0a100]" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" filled={n <= Math.round(nota)} className="h-[18px] w-[18px]" />
      ))}
    </span>
  );
}

/** "Como é trabalhar com a empresa" - SÓ para profissionais logados (quem
 * renderiza garante isso). Anônimo; com menos de 3 avaliações não mostra números. */
export default async function ReputacaoEmpresa({ empresaId, empresaNome }: { empresaId: string; empresaNome: string }) {
  const r = await getReputacaoEmpresa(empresaId);
  const fmt = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <section id="reputacao" aria-labelledby="reputacao-titulo" className="mt-5 scroll-mt-24 rounded-xl border border-border bg-surface p-5">
      <h2 id="reputacao-titulo" className="font-display text-[17px] font-extrabold">
        Como é trabalhar com a {empresaNome}
      </h2>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
        <Icon name="lock" className="h-3.5 w-3.5" />
        Só profissionais veem. Avaliações anônimas.
      </p>

      {r.n < MINIMO_AVALIACOES_EMPRESA || r.media === null ? (
        <p className="mt-4 rounded-lg bg-surface-alt px-3.5 py-3 text-[13px] text-muted">
          Ainda poucas avaliações de profissionais sobre esta empresa.
        </p>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-4">
            <span className="font-display text-[40px] font-extrabold leading-none">{fmt(r.media)}</span>
            <div className="flex flex-col gap-1">
              <Estrelas nota={r.media} />
              <span className="text-[12.5px] text-muted">
                {r.n} avaliações
                {r.denovo[1] > 0 && ` · ${r.denovo[0]} de ${r.denovo[1]} trabalhariam de novo`}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {LINHAS.map(({ chave, rotulo }) => {
              const [sim, total] = r[chave];
              if (total === 0) return null;
              const pct = Math.round((sim / total) * 100);
              return (
                <div key={chave} className="flex flex-col gap-1">
                  <div className="flex justify-between gap-3 text-[13px]">
                    <span>{rotulo}</span>
                    <b>
                      {sim} de {total}
                    </b>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-alt">
                    <div className={`h-full rounded-full ${pct >= 80 ? "bg-ok" : "bg-[#b26a00]"}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {r.comentarios.length > 0 && (
            <div className="mt-5 flex flex-col gap-2.5 border-t border-border pt-4">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wide text-muted">O que disseram</h3>
              {r.comentarios.map((c, i) => (
                <div key={i} className="rounded-lg bg-surface-alt/70 p-3">
                  <div className="flex justify-between gap-2 text-[12px] text-muted">
                    <span>{c.rotulo}</span>
                    <b className="text-text">{c.nota} ★</b>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed">{c.texto}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
