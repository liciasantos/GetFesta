import { query, queryOne } from "@/lib/db";

/** Quantos dias depois do evento o profissional ainda pode avaliar. */
export const DIAS_PARA_AVALIAR_EMPRESA = 30;
/** Abaixo disso a nota não aparece (com 1 ou 2, daria para deduzir quem escreveu). */
export const MINIMO_AVALIACOES_EMPRESA = 3;

const HOJE = `(now() AT TIME ZONE 'America/Sao_Paulo')::date`;

/** Vaga em que o profissional foi selecionado, o evento já passou e ainda
 * está dentro do prazo - condição para poder avaliar. */
const ELEGIVEL = `vc.status = 'selecionado' AND v.status <> 'cancelada'
  AND v.data_evento < ${HOJE} AND v.data_evento >= ${HOJE} - ${DIAS_PARA_AVALIAR_EMPRESA}`;

export type AvaliacaoPendente = {
  vaga_id: string;
  titulo: string | null;
  categoria_nome: string;
  empresa_nome: string;
  data_evento: string;
};

/** Vagas que o profissional pode avaliar e ainda não avaliou (mais recente primeiro). */
export async function listAvaliacoesEmpresaPendentes(profissionalId: string): Promise<AvaliacaoPendente[]> {
  return query<AvaliacaoPendente>(
    `SELECT v.id AS vaga_id, v.titulo, cp.nome AS categoria_nome, e.nome_fantasia AS empresa_nome,
            to_char(v.data_evento, 'YYYY-MM-DD') AS data_evento
       FROM vaga_candidaturas vc
       JOIN vagas_profissionais v ON v.id = vc.vaga_id
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       JOIN empresas e ON e.usuario_id = v.empresa_id
      WHERE vc.profissional_id = $1 AND ${ELEGIVEL}
        AND NOT EXISTS (SELECT 1 FROM avaliacoes_empresa_profissional a WHERE a.vaga_id = v.id AND a.profissional_id = $1)
      ORDER BY v.data_evento DESC`,
    [profissionalId]
  );
}

export type VagaParaAvaliar = AvaliacaoPendente & { empresa_id: string; ja_avaliou: boolean; elegivel: boolean };

/** Dados da vaga para a tela de avaliação, com o motivo se não puder avaliar. */
export async function getVagaParaAvaliar(vagaId: string, profissionalId: string): Promise<VagaParaAvaliar | null> {
  if (!/^[0-9a-f-]{36}$/i.test(vagaId)) return null;
  return queryOne<VagaParaAvaliar>(
    `SELECT v.id AS vaga_id, v.titulo, cp.nome AS categoria_nome, e.nome_fantasia AS empresa_nome, v.empresa_id,
            to_char(v.data_evento, 'YYYY-MM-DD') AS data_evento,
            EXISTS (SELECT 1 FROM avaliacoes_empresa_profissional a WHERE a.vaga_id = v.id AND a.profissional_id = $2) AS ja_avaliou,
            (${ELEGIVEL}) AS elegivel
       FROM vaga_candidaturas vc
       JOIN vagas_profissionais v ON v.id = vc.vaga_id
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       JOIN empresas e ON e.usuario_id = v.empresa_id
      WHERE vc.vaga_id = $1 AND vc.profissional_id = $2`,
    [vagaId, profissionalId]
  );
}

/** Para a lista de vagas concluídas: quais já foram avaliadas e quais ainda dá para avaliar. */
export async function situacaoAvaliacaoVagas(
  profissionalId: string,
  vagaIds: string[]
): Promise<Record<string, "avaliada" | "pode_avaliar" | "fora_do_prazo">> {
  if (vagaIds.length === 0) return {};
  const linhas = await query<{ id: string; avaliada: boolean; elegivel: boolean }>(
    `SELECT v.id,
            EXISTS (SELECT 1 FROM avaliacoes_empresa_profissional a WHERE a.vaga_id = v.id AND a.profissional_id = $1) AS avaliada,
            (${ELEGIVEL}) AS elegivel
       FROM vaga_candidaturas vc
       JOIN vagas_profissionais v ON v.id = vc.vaga_id
      WHERE vc.profissional_id = $1 AND v.id = ANY($2::uuid[])`,
    [profissionalId, vagaIds]
  );
  return Object.fromEntries(
    linhas.map((l) => [l.id, l.avaliada ? "avaliada" : l.elegivel ? "pode_avaliar" : "fora_do_prazo"])
  );
}

export type NotaEmpresa = { media: number; n: number };

/** Nota resumida de várias empresas (só as com o mínimo de avaliações). */
export async function notasEmpresas(empresaIds: string[]): Promise<Record<string, NotaEmpresa>> {
  const ids = [...new Set(empresaIds)];
  if (ids.length === 0) return {};
  const linhas = await query<{ empresa_id: string; media: string; n: number }>(
    `SELECT empresa_id, round(avg(nota), 1)::text AS media, count(*)::int AS n
       FROM avaliacoes_empresa_profissional
      WHERE empresa_id = ANY($1::uuid[])
      GROUP BY empresa_id
     HAVING count(*) >= $2`,
    [ids, MINIMO_AVALIACOES_EMPRESA]
  );
  return Object.fromEntries(linhas.map((l) => [l.empresa_id, { media: Number(l.media), n: l.n }]));
}

export type ReputacaoEmpresa = {
  n: number;
  media: number | null;
  /** [sim, respondidas] por pergunta */
  pagou: [number, number];
  briefing: [number, number];
  respeito: [number, number];
  horario: [number, number];
  denovo: [number, number];
  comentarios: { rotulo: string; nota: number; texto: string }[];
};

/** Reputação completa de uma empresa (para profissionais). Com menos de
 * MINIMO_AVALIACOES_EMPRESA só devolve `n`, sem números nem comentários. */
export async function getReputacaoEmpresa(empresaId: string, limiteComentarios = 3): Promise<ReputacaoEmpresa> {
  const r = await queryOne<{
    n: number;
    media: string | null;
    pagou_s: number; pagou_t: number;
    briefing_s: number; briefing_t: number;
    respeito_s: number; respeito_t: number;
    horario_s: number; horario_t: number;
    denovo_s: number; denovo_t: number;
  }>(
    `SELECT count(*)::int AS n, round(avg(nota), 1)::text AS media,
            count(*) FILTER (WHERE pagou)::int AS pagou_s, count(pagou)::int AS pagou_t,
            count(*) FILTER (WHERE briefing)::int AS briefing_s, count(briefing)::int AS briefing_t,
            count(*) FILTER (WHERE respeito)::int AS respeito_s, count(respeito)::int AS respeito_t,
            count(*) FILTER (WHERE horario)::int AS horario_s, count(horario)::int AS horario_t,
            count(*) FILTER (WHERE trabalharia_de_novo)::int AS denovo_s, count(trabalharia_de_novo)::int AS denovo_t
       FROM avaliacoes_empresa_profissional WHERE empresa_id = $1`,
    [empresaId]
  );
  const n = r?.n ?? 0;
  const vazio: ReputacaoEmpresa = {
    n, media: null, pagou: [0, 0], briefing: [0, 0], respeito: [0, 0], horario: [0, 0], denovo: [0, 0], comentarios: [],
  };
  if (!r || n < MINIMO_AVALIACOES_EMPRESA) return vazio;

  const comentarios = await query<{ categoria_nome: string | null; mes: string; nota: number; comentario: string }>(
    `SELECT categoria_nome, to_char(criado_em AT TIME ZONE 'America/Sao_Paulo', 'MM/YYYY') AS mes, nota, comentario
       FROM avaliacoes_empresa_profissional
      WHERE empresa_id = $1 AND comentario IS NOT NULL AND NOT oculto
      ORDER BY criado_em DESC LIMIT $2`,
    [empresaId, limiteComentarios]
  );
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return {
    n,
    media: r.media ? Number(r.media) : null,
    pagou: [r.pagou_s, r.pagou_t],
    briefing: [r.briefing_s, r.briefing_t],
    respeito: [r.respeito_s, r.respeito_t],
    horario: [r.horario_s, r.horario_t],
    denovo: [r.denovo_s, r.denovo_t],
    comentarios: comentarios.map((c) => {
      const [mm, yyyy] = c.mes.split("/");
      return {
        rotulo: `Profissional${c.categoria_nome ? ` de ${c.categoria_nome}` : ""} · ${MESES[Number(mm) - 1]}/${yyyy}`,
        nota: c.nota,
        texto: c.comentario,
      };
    }),
  };
}

export type AvaliacaoEmpresaAdmin = {
  id: string;
  empresa_nome: string;
  profissional_nome: string;
  categoria_nome: string | null;
  nota: number;
  comentario: string | null;
  oculto: boolean;
  quando: string;
};

export async function listAvaliacoesEmpresaAdmin(): Promise<AvaliacaoEmpresaAdmin[]> {
  return query<AvaliacaoEmpresaAdmin>(
    `SELECT a.id, e.nome_fantasia AS empresa_nome, p.nome AS profissional_nome, a.categoria_nome, a.nota, a.comentario, a.oculto,
            to_char(a.criado_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') AS quando
       FROM avaliacoes_empresa_profissional a
       JOIN empresas e ON e.usuario_id = a.empresa_id
       JOIN profissionais p ON p.usuario_id = a.profissional_id
      ORDER BY a.criado_em DESC LIMIT 300`
  );
}
