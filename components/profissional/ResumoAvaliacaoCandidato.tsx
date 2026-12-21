import { Icon } from "@/components/Icon";
import { MOTIVOS_NEGATIVOS, atencaoVisivel, motivoPorSlug } from "@/lib/avaliacao-motivos";

/** Linha curta de reputação do candidato na lista da vaga: nota e 2 pontos fortes
 * mais citados, mais 1 ponto de atenção se houver. O detalhe completo está no perfil. */
export default function ResumoAvaliacaoCandidato({ nota, total, motivos }: { nota: number | null; total: number; motivos: { slug: string; qtd: number }[] }) {
  if (!total || nota === null) return <p className="mt-1 text-[11px] font-semibold text-muted-2">Novo na plataforma · ainda sem avaliações</p>;
  const ehNegativo = (slug: string) => MOTIVOS_NEGATIVOS.some((m) => m.slug === slug);
  const fortes = motivos.filter((m) => !ehNegativo(m.slug)).slice(0, 2);
  // "faltou" sempre vem primeiro: é o que a empresa mais precisa saber
  const atencao = motivos.find((m) => m.slug === "faltou" && atencaoVisivel(m.slug, m.qtd)) ?? motivos.find((m) => ehNegativo(m.slug) && atencaoVisivel(m.slug, m.qtd));
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[12px] font-extrabold">
        <Icon name="star" filled className="h-3.5 w-3.5 text-gold" /> {nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
        <span className="font-semibold text-muted">({total})</span>
      </span>
      {fortes.map((f) => {
        const m = motivoPorSlug(f.slug);
        return m ? (
          <span key={f.slug} className="rounded-full bg-ok-soft px-2 py-0.5 text-[10.5px] font-semibold text-ok">
            {m.emoji} {m.rotulo} {f.qtd}
          </span>
        ) : null;
      })}
      {atencao && motivoPorSlug(atencao.slug) && (
        <span className="rounded-full bg-note-bg px-2 py-0.5 text-[10.5px] font-semibold text-note-text">
          {motivoPorSlug(atencao.slug)!.emoji} {motivoPorSlug(atencao.slug)!.rotulo} {atencao.qtd}
        </span>
      )}
    </div>
  );
}
