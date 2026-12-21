import { query, queryOne } from "@/lib/db";

export type CategoriaProfissional = { id: number; slug: string; nome: string };

export async function listCategoriasProfissionais(): Promise<CategoriaProfissional[]> {
  return query<CategoriaProfissional>(`SELECT id, slug, nome FROM categorias_profissionais ORDER BY nome`);
}

export type PerfilProfissional = {
  usuario_id: string;
  slug: string;
  nome: string;
  foto_perfil_url: string | null;
  bairro_id: number | null;
  bairro_nome: string | null;
  cidade_id: number | null;
  cidade_nome: string | null;
  disponibilidade_status: "disponivel" | "indisponivel" | "nao_informado";
  sexo: string | null;
  medidas_habilitadas: boolean;
  altura_cm: number | null;
  peso_kg: number | null;
  cintura_cm: number | null;
  manequim: string | null;
  calcado: string | null;
  tem_tatuagem: string | null;
  tempo_experiencia_meses: number | null;
  nota_media: number | null;
  total_avaliacoes: number;
  portfolio_pdf_url: string | null;
  portfolio_pdf_nome: string | null;
  portfolio_liberado_gratis: boolean;
  cpf: string | null;
  instagram: string | null;
  categorias: { id: number; nome: string }[];
  galeria: { id: string; url: string }[];
  videoLinks: { id: string; url: string }[];
};

/** Aceita tanto o slug (URL bonita, /profissional/nome-sobrenome) quanto o
 * uuid antigo - links já existentes continuam funcionando. */
export async function getMeuPerfilProfissional(idOuSlug: string): Promise<PerfilProfissional | null> {
  const base = await queryOne<{
    usuario_id: string;
    slug: string;
    nome: string;
    foto_perfil_url: string | null;
    bairro_id: number | null;
    bairro_nome: string | null;
    cidade_id: number | null;
    cidade_nome: string | null;
    disponibilidade_status: "disponivel" | "indisponivel" | "nao_informado";
    sexo: string | null;
    medidas_habilitadas: boolean;
    altura_cm: number | null;
    peso_kg: number | null;
    cintura_cm: number | null;
    manequim: string | null;
    calcado: string | null;
    tem_tatuagem: string | null;
    tempo_experiencia_meses: number | null;
    nota_media: number | null;
    total_avaliacoes: number;
    portfolio_pdf_url: string | null;
    portfolio_pdf_nome: string | null;
    portfolio_liberado_gratis: boolean;
    cpf: string | null;
    instagram: string | null;
  }>(
    `SELECT p.usuario_id, p.slug, p.nome,
            CASE WHEN p.foto_perfil_url LIKE 'data:%' THEN '/api/profissional/' || p.usuario_id || '/foto?v=' || length(p.foto_perfil_url)
                 ELSE p.foto_perfil_url END AS foto_perfil_url,
            p.bairro_id, b.nome AS bairro_nome,
            ci.id AS cidade_id, ci.nome AS cidade_nome, p.disponibilidade_status,
            p.sexo, p.medidas_habilitadas, p.altura_cm, p.peso_kg, p.cintura_cm, p.manequim, p.calcado, p.tem_tatuagem,
            p.tempo_experiencia_meses,
            (SELECT ROUND(AVG(ap.nota)::numeric, 1) FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS nota_media,
            (SELECT COUNT(*)::int FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS total_avaliacoes,
            p.portfolio_pdf_url, p.portfolio_pdf_nome, p.portfolio_liberado_gratis, p.cpf, p.instagram
     FROM profissionais p
     LEFT JOIN bairros b ON b.id = p.bairro_id
     LEFT JOIN cidades ci ON ci.id = b.cidade_id
     WHERE p.usuario_id::text = $1 OR p.slug = $1`,
    [idOuSlug]
  );
  if (!base) return null;
  const usuarioId = base.usuario_id;

  const [categorias, galeria, videoLinks] = await Promise.all([
    query<{ id: number; nome: string }>(
      `SELECT cp.id, cp.nome
       FROM profissional_categorias pc
       JOIN categorias_profissionais cp ON cp.id = pc.categoria_id
       WHERE pc.profissional_id = $1
       ORDER BY cp.nome`,
      [usuarioId]
    ),
    query<{ id: string; url: string }>(
      `SELECT id, CASE WHEN url LIKE 'data:%' THEN '/api/imagem/galeria-profissional/' || id ELSE url END AS url
         FROM profissional_galeria WHERE profissional_id = $1 AND tipo = 'foto' ORDER BY ordem ASC`,
      [usuarioId]
    ),
    query<{ id: string; url: string }>(
      `SELECT id, url FROM profissional_galeria WHERE profissional_id = $1 AND tipo = 'video_link' ORDER BY ordem ASC`,
      [usuarioId]
    ),
  ]);

  return { ...base, categorias, galeria, videoLinks };
}

/** Telefone fica em usuarios, não em profissionais - só usado quando uma
 * empresa autenticada precisa contatar o profissional (ex.: candidatura a
 * uma vaga ou visita ao perfil dele). */
export async function getTelefoneProfissional(usuarioId: string): Promise<string | null> {
  const row = await queryOne<{ telefone: string | null }>(`SELECT telefone FROM usuarios WHERE id = $1`, [usuarioId]);
  return row?.telefone ?? null;
}

export type ComentarioAvaliacaoProfissional = {
  id: string;
  nota: number;
  comentario: string;
  criado_em: string;
};

/** Comentários que empresas deixaram pro profissional após fechar uma vaga -
 * sempre anônimo (não expõe qual empresa avaliou, pra não inibir feedback
 * sincero); só entram avaliações com texto (nota sozinha não aparece aqui,
 * ela já alimenta o nota_media exibido no topo do perfil). */
export async function listComentariosProfissional(profissionalId: string): Promise<ComentarioAvaliacaoProfissional[]> {
  return query<ComentarioAvaliacaoProfissional>(
    `SELECT id, nota, comentario, criado_em
     FROM avaliacoes_profissional
     WHERE profissional_id = $1 AND comentario IS NOT NULL AND comentario <> ''
     ORDER BY criado_em DESC
     LIMIT 50`,
    [profissionalId]
  );
}

export type ProfissionalBusca = {
  usuario_id: string;
  slug: string;
  nome: string;
  foto: string | null;
  bairro_nome: string | null;
  cidade_nome: string | null;
  categoria_principal: string | null;
  nota_media: number | null;
  total_avaliacoes: number;
  aprovada_para_destaque: boolean;
};

export type FiltrosBuscaProfissional = {
  cidadeId?: number;
  sexo?: string;
  categoriaId?: number;
};

/** Profissionais visíveis pra essa empresa - regra de negócio: um profissional
 * só aparece se pelo menos uma das funções dele (ex.: Cozinheiro) for
 * compatível com pelo menos uma das categorias de serviço da empresa (ex.:
 * Buffet), via categoria_profissional_compatibilidade (ver /admin, mapa
 * seedado em db/backfill... n/a, seed direto na migração).
 * apenasDestaque=true filtra só quem pagou pra aparecer em destaque.
 * Sempre embaralha a ordem a cada chamada (pra nao sempre mostrar os mesmos
 * primeiro) - a lista é paginada no cliente (ver ProfissionaisPainel.tsx),
 * 5 por vez em "Profissionais em destaque" e 20 por vez (5 colunas x 4
 * linhas) em "Buscar profissionais", que também aceita os filtros de
 * cidade/sexo/categoria. */
export async function listProfissionaisCompativeis(
  empresaId: string,
  apenasDestaque = false,
  filtros: FiltrosBuscaProfissional = {}
): Promise<ProfissionalBusca[]> {
  const params: unknown[] = [empresaId, apenasDestaque];
  const condicoes = [`($2::boolean = false OR p.aprovada_para_destaque = true)`];

  if (filtros.cidadeId) {
    params.push(filtros.cidadeId);
    condicoes.push(`b.cidade_id = $${params.length}`);
  }
  if (filtros.sexo) {
    params.push(filtros.sexo);
    condicoes.push(`p.sexo = $${params.length}`);
  }
  if (filtros.categoriaId) {
    params.push(filtros.categoriaId);
    condicoes.push(
      `EXISTS (SELECT 1 FROM profissional_categorias pcf WHERE pcf.profissional_id = p.usuario_id AND pcf.categoria_id = $${params.length})`
    );
  }

  // SELECT DISTINCT nao aceita ORDER BY random() diretamente (o Postgres
  // exige que toda expressao do ORDER BY apareça na lista de colunas
  // selecionadas) - por isso o DISTINCT roda numa subquery e o ORDER
  // BY/LIMIT ficam na consulta de fora, ja sem risco de duplicata.
  return query<ProfissionalBusca>(
    `SELECT * FROM (
       SELECT DISTINCT
          p.usuario_id, p.slug, p.nome,
          CASE WHEN COALESCE(
            p.foto_perfil_url,
            (SELECT url FROM profissional_galeria g WHERE g.profissional_id = p.usuario_id AND g.tipo = 'foto' ORDER BY g.ordem ASC LIMIT 1)
          ) LIKE 'data:%' THEN '/api/profissional/' || p.usuario_id || '/foto' ELSE COALESCE(
            p.foto_perfil_url,
            (SELECT url FROM profissional_galeria g WHERE g.profissional_id = p.usuario_id AND g.tipo = 'foto' ORDER BY g.ordem ASC LIMIT 1)
          ) END AS foto,
          b.nome AS bairro_nome, ci.nome AS cidade_nome,
          (
            SELECT cp2.nome FROM profissional_categorias pc2
            JOIN categorias_profissionais cp2 ON cp2.id = pc2.categoria_id
            WHERE pc2.profissional_id = p.usuario_id ORDER BY cp2.nome LIMIT 1
          ) AS categoria_principal,
          (SELECT ROUND(AVG(ap.nota)::numeric, 1) FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS nota_media,
          (SELECT COUNT(*)::int FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS total_avaliacoes,
          p.aprovada_para_destaque
       FROM profissionais p
       JOIN profissional_categorias pc ON pc.profissional_id = p.usuario_id
       JOIN categoria_profissional_compatibilidade comp ON comp.categoria_profissional_id = pc.categoria_id
       JOIN empresa_categorias ec ON ec.categoria_id = comp.categoria_id AND ec.empresa_id = $1
       LEFT JOIN bairros b ON b.id = p.bairro_id
       LEFT JOIN cidades ci ON ci.id = b.cidade_id
       WHERE ${condicoes.join(" AND ")}
     ) sub
     ORDER BY random()
     LIMIT ${apenasDestaque ? 30 : 60}`,
    params
  );
}


export type ResumoAvaliacoes = {
  total: number;
  media: number | null;
  /** índice 0 = 1 estrela ... 4 = 5 estrelas */
  distribuicao: [number, number, number, number, number];
  motivos: { slug: string; quantidade: number }[];
  /** mensagens livres, sem nome da empresa e sem a vaga: só nota, texto e mês */
  mensagens: { id: string; nota: number; comentario: string; motivos: string[]; criadoEm: Date }[];
};

/** Tudo que o profissional vê sobre as avaliações que recebeu - sempre anônimo. */
export async function getResumoAvaliacoesProfissional(profissionalId: string): Promise<ResumoAvaliacoes> {
  const [dist, motivos, mensagens] = await Promise.all([
    query<{ nota: number; qtd: string }>(`SELECT nota, count(*)::text AS qtd FROM avaliacoes_profissional WHERE profissional_id = $1 GROUP BY nota`, [profissionalId]),
    query<{ slug: string; qtd: string }>(
      `SELECT m AS slug, count(*)::text AS qtd FROM avaliacoes_profissional, unnest(motivos) AS m
        WHERE profissional_id = $1 GROUP BY m ORDER BY count(*) DESC, m LIMIT 20`,
      [profissionalId]
    ),
    query<{ id: string; nota: number; comentario: string; motivos: string[]; criado_em: Date }>(
      `SELECT id, nota, comentario, motivos, criado_em FROM avaliacoes_profissional
        WHERE profissional_id = $1 AND comentario IS NOT NULL AND btrim(comentario) <> ''
        ORDER BY criado_em DESC LIMIT 20`,
      [profissionalId]
    ),
  ]);
  const distribuicao: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  let soma = 0;
  let total = 0;
  for (const d of dist) {
    const q = Number(d.qtd);
    distribuicao[d.nota - 1] = q;
    soma += d.nota * q;
    total += q;
  }
  return {
    total,
    media: total ? Math.round((soma / total) * 100) / 100 : null,
    distribuicao,
    motivos: motivos.map((m) => ({ slug: m.slug, quantidade: Number(m.qtd) })),
    mensagens: mensagens.map((m) => ({ id: m.id, nota: m.nota, comentario: m.comentario, motivos: m.motivos ?? [], criadoEm: m.criado_em })),
  };
}
