import { Estrelas } from "@/components/Icon";
import { MOTIVOS_POSITIVOS, atencaoVisivel, motivoPorSlug } from "@/lib/avaliacao-motivos";
import type { ResumoAvaliacoes } from "@/lib/data/profissionais";

/** Resumo das avaliações no perfil do profissional, visto pela empresa: média, barras por
 * estrela, pontos fortes e pontos de atenção mais citados. A empresa precisa do quadro
 * completo para saber quem está contratando. Sempre anônimo. */
export default function AvaliacoesParaEmpresa({ resumo }: { resumo: ResumoAvaliacoes }) {
  const { total, media, distribuicao, motivos } = resumo;
  if (total === 0) return null;
  const maior = Math.max(1, ...distribuicao);
  const fortes = motivos.filter((m) => MOTIVOS_POSITIVOS.some((p) => p.slug === m.slug)).slice(0, 4);
  const atencao = motivos.filter((m) => atencaoVisivel(m.slug, m.quantidade)).slice(0, 4);

  return (
    <section aria-labelledby="avaliacoes-empresas" className="mt-5 rounded-xl border border-border bg-surface p-5">
      <h2 id="avaliacoes-empresas" className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">
        Avaliações de empresas
      </h2>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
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
        <div className="mt-4">
          <h3 className="text-[13px] font-extrabold">Pontos fortes mais citados</h3>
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
      {atencao.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[13px] font-extrabold">Pontos de atenção citados</h3>
          <p className="mt-1.5 flex flex-wrap gap-2">
            {atencao.map((f) => {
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
      <p className="mt-3 text-[11px] text-muted-2">Avaliações de empresas que já contrataram esse profissional. A identidade de quem avaliou não é exibida.</p>
    </section>
  );
}
