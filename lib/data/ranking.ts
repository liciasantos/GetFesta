import { query } from "@/lib/db";
import { calcularPontuacao, type Pontuacao } from "@/lib/ranking";

export type EmpresaRanking = {
  empresaId: string;
  slug: string;
  nome: string;
  logoUrl: string | null;
  seloVerificado: boolean;
  estados: string[];
  nota: number;
  avaliacoes: number;
  pontuacao: Pontuacao;
  posicao: number; // posição no recorte pedido (Brasil ou estado)
};

type Linha = {
  empresa_id: string;
  slug: string;
  nome: string;
  logo_url: string | null;
  selo_verificado: boolean;
  estados: string[] | null;
  nota: string | null;
  avaliacoes: number;
  pontuais: string;
  registros: string;
  taxa_resposta: string | null;
  atividade: string;
};

/** Empresas com pelo menos um sinal (avaliação ou atividade recente), já com
 * pontuação, ordenadas da maior pra menor. `estado` filtra quem atua no
 * estado e reordena as posições dentro dele. Pontuação calculada na hora:
 * não há tabela nova nem rotina agendada. */
export async function listRanking(opts: { estado?: string; limite?: number } = {}): Promise<EmpresaRanking[]> {
  const linhas = await query<Linha>(
    `SELECT e.usuario_id AS empresa_id, e.slug, e.nome_fantasia AS nome,
       CASE WHEN e.logo_url LIKE 'data:%' THEN '/api/empresa/' || e.usuario_id || '/logo' ELSE e.logo_url END AS logo_url,
       e.selo_verificado, e.nota_media AS nota, e.total_avaliacoes AS avaliacoes, e.taxa_resposta_pct AS taxa_resposta,
       (SELECT array_agg(DISTINCT c.estado::text ORDER BY c.estado::text)
          FROM empresa_areas_atuacao a JOIN cidades c ON c.id = a.cidade_id
         WHERE a.empresa_id = e.usuario_id) AS estados,
       (SELECT count(*) FROM avaliacoes_empresa_profissional x WHERE x.empresa_id = e.usuario_id AND x.horario IS TRUE)
         + (SELECT count(*) FROM permuta_avaliacoes p WHERE p.avaliado_id = e.usuario_id AND p.pontual) AS pontuais,
       (SELECT count(*) FROM avaliacoes_empresa_profissional x WHERE x.empresa_id = e.usuario_id AND x.horario IS NOT NULL)
         + (SELECT count(*) FROM permuta_avaliacoes p WHERE p.avaliado_id = e.usuario_id) AS registros,
       (SELECT count(*) FROM pedido_interesses i WHERE i.empresa_id = e.usuario_id AND i.criado_em > now() - interval '90 days')
         + (SELECT count(*) FROM avaliacoes v WHERE v.empresa_id = e.usuario_id AND v.criado_em > now() - interval '90 days') AS atividade
     FROM empresas e
     WHERE e.perfil_reivindicado = TRUE`
  );

  const comPontuacao = linhas
    .map((l) => {
      const nota = Number(l.nota ?? 0);
      const pontuacao = calcularPontuacao({
        nota,
        avaliacoes: l.avaliacoes,
        pontuais: Number(l.pontuais),
        registrosPontualidade: Number(l.registros),
        taxaResposta: Number(l.taxa_resposta ?? 0),
        atividade90d: Number(l.atividade),
      });
      return { l, nota, pontuacao };
    })
    // só entra quem já tem algum sinal real (nota ou atividade), pra não encher a lista de perfis parados
    .filter(({ l }) => l.avaliacoes > 0 || Number(l.atividade) > 0 || Number(l.registros) > 0)
    .filter(({ l }) => !opts.estado || (l.estados ?? []).includes(opts.estado))
    .sort((a, b) => b.pontuacao.total - a.pontuacao.total || b.l.avaliacoes - a.l.avaliacoes || a.l.nome.localeCompare(b.l.nome));

  return comPontuacao.slice(0, opts.limite ?? 50).map(({ l, nota, pontuacao }, i) => ({
    empresaId: l.empresa_id,
    slug: l.slug,
    nome: l.nome,
    logoUrl: l.logo_url,
    seloVerificado: l.selo_verificado,
    estados: l.estados ?? [],
    nota,
    avaliacoes: l.avaliacoes,
    pontuacao,
    posicao: i + 1,
  }));
}

/** Posição de uma empresa no Brasil e no estado onde mais atua (pro painel dela). */
export async function getPosicaoEmpresa(
  empresaId: string
): Promise<{ brasil: number | null; estado: { sigla: string; posicao: number } | null; total: number; pontuacao: Pontuacao | null } | null> {
  const todas = await listRanking({ limite: 5000 });
  const eu = todas.find((e) => e.empresaId === empresaId);
  if (!eu) return null;
  let estado: { sigla: string; posicao: number } | null = null;
  for (const sigla of eu.estados) {
    const doEstado = todas.filter((e) => e.estados.includes(sigla));
    const posicao = doEstado.findIndex((e) => e.empresaId === empresaId) + 1;
    if (posicao > 0 && (!estado || posicao < estado.posicao)) estado = { sigla, posicao };
  }
  return { brasil: eu.posicao, estado, total: todas.length, pontuacao: eu.pontuacao };
}
