import { Estrelas } from "@/components/Icon";
import { MOTIVOS_NEGATIVOS, MOTIVOS_POSITIVOS, motivoPorSlug } from "@/lib/avaliacao-motivos";
import type { ResumoAvaliacoes } from "@/lib/data/profissionais";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const mesAno = (d: Date) => {
  const x = new Date(d);
  return `${MESES[x.getUTCMonth()]} de ${x.getUTCFullYear()}`;
};

/** "Suas avaliações" do profissional: média, barras por estrela, pontos fortes e
 * mensagens das empresas. Anônimo: nunca mostra qual empresa avaliou. */
export default function MinhasAvaliacoes({ resumo }: { resumo: ResumoAvaliacoes }) {
  const { total, media, distribuicao, motivos, mensagens } = resumo;
  const maior = Math.max(1, ...distribuicao);
  const fortes = motivos.filter((m) => MOTIVOS_POSITIVOS.some((p) => p.slug === m.slug));
  const melhorar = motivos.filter((m) => MOTIVOS_NEGATIVOS.some((p) => p.slug === m.slug));

  return (
    <section aria-labelledby="inicio-avaliacoes" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div>
        <h2 id="inicio-avaliacoes" className="font-display text-[18px] font-extrabold">
          Suas avaliações
        </h2>
        <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
          As empresas avaliam você depois dos trabalhos. É tudo anônimo: você vê a nota e as mensagens, mas não qual empresa avaliou. Nem todas as empresas avaliam.
        </p>
      </div>

      {total === 0 ? (
        <p className="rounded-xl bg-surface-alt p-4 text-[13.5px] text-muted">
          Você ainda não recebeu avaliações. Depois de cada trabalho, a empresa pode avaliar você por aqui.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="text-center">
              <p className="font-display text-[44px] font-extrabold leading-none">{media?.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <div className="mt-1.5 flex justify-center">
                <Estrelas nota={Math.round(media ?? 0)} className="h-4 w-4" />
              </div>
              <p className="mt-1 text-[12px] text-muted">
                {total} {total === 1 ? "avaliação" : "avaliações"}
              </p>
            </div>
            <ul className="flex min-w-[200px] flex-1 flex-col gap-1.5" aria-label="Avaliações por número de estrelas">
              {[5, 4, 3, 2, 1].map((n) => {
                const q = distribuicao[n - 1];
                return (
                  <li key={n} className="flex items-center gap-2.5 text-[13px]">
                    <span className="w-[62px] shrink-0 font-semibold">{n} {n === 1 ? "estrela" : "estrelas"}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-alt">
                      <span className="block h-full rounded-full bg-gold" style={{ width: q ? `${Math.max(6, (q / maior) * 100)}%` : "0%" }} />
                    </span>
                    <span className="w-7 shrink-0 text-right tabular-nums text-muted">{q}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {fortes.length > 0 && (
            <div>
              <h3 className="text-[13px] font-extrabold">Seus pontos fortes</h3>
              <p className="mt-1.5 flex flex-wrap gap-2">
                {fortes.map((f) => {
                  const m = motivoPorSlug(f.slug);
                  return m ? (
                    <span key={f.slug} className="rounded-full bg-ok-soft px-3 py-1.5 text-[12.5px] font-semibold text-ok">
                      {m.emoji} {m.rotulo} <b className="ml-0.5">{f.quantidade}</b>
                    </span>
                  ) : null;
                })}
              </p>
            </div>
          )}
          {melhorar.length > 0 && (
            <div>
              <h3 className="text-[13px] font-extrabold">Para melhorar</h3>
              <p className="mt-1.5 flex flex-wrap gap-2">
                {melhorar.map((f) => {
                  const m = motivoPorSlug(f.slug);
                  return m ? (
                    <span key={f.slug} className="rounded-full bg-note-bg px-3 py-1.5 text-[12.5px] font-semibold text-note-text">
                      {m.emoji} {m.rotulo} <b className="ml-0.5">{f.quantidade}</b>
                    </span>
                  ) : null;
                })}
              </p>
            </div>
          )}

          {mensagens.length > 0 && (
            <div>
              <h3 className="text-[13px] font-extrabold">Mensagens das empresas</h3>
              <ul className="mt-2 flex flex-col gap-2.5">
                {mensagens.slice(0, 5).map((m) => (
                  <li key={m.id} className="rounded-xl bg-surface-alt p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Estrelas nota={m.nota} />
                      <span className="text-[11.5px] text-muted">{mesAno(m.criadoEm)}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line break-words text-[13.5px] leading-snug">{m.comentario}</p>
                    <p className="mt-1 text-[11.5px] text-muted">Uma empresa que contratou você</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
