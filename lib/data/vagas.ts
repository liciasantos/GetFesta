import { cache } from "react";
import { query, queryOne } from "@/lib/db";

export type VagaFeedItem = {
  id: string;
  categoria_nome: string;
  /** nome livre dado pela empresa (opcional) - ver lib/vaga.ts:nomeDaVaga */
  titulo: string | null;
  cidade_nome: string;
  bairro_nome: string | null;
  data_evento: string;
  hora_inicio: string;
  duracao_horas: string;
  valor: string | null;
  descricao: string;
  criado_em: string;
  empresa_nome_fantasia: string;
  /** telefone de contato da empresa - só vem preenchido quando ESTE
   * profissional foi selecionado pra vaga (a empresa aceitou, então o contato
   * é liberado) E o evento ainda não aconteceu; em qualquer outro caso é null
   * e nunca sai do servidor. Se ele desistir, a candidatura é apagada e o
   * telefone some junto. */
  empresa_telefone: string | null;
  /** endereço completo do evento - mesma regra: só quando ESTE profissional
   * foi selecionado; senão null */
  endereco: string | null;
  endereco_instrucoes: string | null;
  sexo_desejado: string;
  /** status da vaga em si (aberta/preenchida/cancelada) - junto com
   * candidatura_status, decide o que mostrar pro profissional (ver
   * app/perfil-profissional/page.tsx). */
  status: string;
  /** status da candidatura desse profissional especifico nessa vaga
   * ('candidatado'/'selecionado'/'recusado') - null quando ele nunca se
   * candidatou. */
  candidatura_status: string | null;
  /** quantas pessoas a empresa precisa pra essa vaga, e quantas já foram
   * selecionadas - dá pro profissional uma ideia da concorrência (ex.: "vaga
   * pra 3 pessoas, 1 já selecionada"). */
  vagas_desejadas: number;
  vagas_selecionadas: number;
};

/** Vagas que o profissional pode ver: as em aberto que combinam com suas
 * funções e estado (mesmo padrão de "lead compatível" já usado pra pedidos
 * no painel da empresa, lib/data/pedidos.ts:listPedidosCompativeis, só que
 * na direção inversa) MAIS qualquer vaga que ele já se candidatou antes,
 * mesmo que ela tenha sido preenchida/cancelada depois - assim ele continua
 * vendo o resultado da candidatura (selecionado ou nao) em vez da vaga
 * simplesmente sumir da lista. Vagas abertas de evento que ja passou nao
 * aparecem (ficam "abertas" ate a empresa encerrar, mas ninguem mais pode se
 * candidatar a elas); ordem: eventos mais proximos primeiro, passados (so as
 * que ele se candidatou) no fim. Compara por estado (nao cidade) pra nao
 * esconder vagas de cidades vizinhas na mesma regiao metropolitana (ex.:
 * profissional de Nilopolis ve vaga na capital do RJ). sexo_desejado=
 * 'indiferente' aparece pra todo mundo; senão, só combina se bater com o
 * sexo do profissional (quem é nao_binario/prefiro_nao_informar ou nao
 * informou so ve vagas indiferentes). */
export async function listVagasCompativeis(
  profissionalId: string
): Promise<(VagaFeedItem & { ja_candidatado: boolean; nao_vista: boolean; empresa_id: string })[]> {
  return query<VagaFeedItem & { ja_candidatado: boolean; nao_vista: boolean; empresa_id: string }>(
    `SELECT
       v.id, v.titulo, cp.nome AS categoria_nome, ci.nome AS cidade_nome, b.nome AS bairro_nome,
       v.data_evento, v.hora_inicio, v.duracao_horas, v.valor, v.descricao, v.criado_em, v.sexo_desejado,
       v.status, v.vagas_desejadas,
       (SELECT count(*)::int FROM vaga_candidaturas vc2 WHERE vc2.vaga_id = v.id AND vc2.status = 'selecionado') AS vagas_selecionadas,
       e.nome_fantasia AS empresa_nome_fantasia, v.empresa_id,
       CASE WHEN vc.status = 'selecionado' AND v.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date
            THEN e.telefone_contato END AS empresa_telefone,
       CASE WHEN vc.status = 'selecionado' THEN v.endereco END AS endereco,
       CASE WHEN vc.status = 'selecionado' THEN v.endereco_instrucoes END AS endereco_instrucoes,
       vc.status AS candidatura_status,
       (vc.id IS NOT NULL) AS ja_candidatado,
       -- publicada depois da última vez que ele abriu a aba Vagas (etiqueta "Nova" + selo do menu)
       (vc.id IS NULL AND v.status = 'aberta' AND v.criado_em > p.vagas_vistas_em) AS nao_vista
     FROM vagas_profissionais v
     JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
     JOIN cidades ci ON ci.id = v.cidade_id
     LEFT JOIN bairros b ON b.id = v.bairro_id
     JOIN empresas e ON e.usuario_id = v.empresa_id
     JOIN profissionais p ON p.usuario_id = $1
     LEFT JOIN bairros pb ON pb.id = p.bairro_id
     LEFT JOIN cidades pci ON pci.id = pb.cidade_id
     LEFT JOIN vaga_candidaturas vc ON vc.vaga_id = v.id AND vc.profissional_id = $1
     WHERE (
       (v.status = 'aberta'
        AND v.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date
        AND pci.estado = ci.estado
        AND (v.sexo_desejado = 'indiferente' OR v.sexo_desejado = p.sexo)
        AND EXISTS (
          SELECT 1 FROM profissional_categorias pc WHERE pc.profissional_id = $1 AND pc.categoria_id = v.categoria_profissional_id
        ))
       OR vc.id IS NOT NULL
     )
     ORDER BY
       (v.data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date),
       CASE WHEN v.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN v.data_evento END ASC,
       v.data_evento DESC`,
    [profissionalId]
  );
}

export type MinhaVaga = {
  id: string;
  categoria_profissional_id: number;
  categoria_nome: string;
  /** nome livre dado pela empresa (opcional) - ver lib/vaga.ts:nomeDaVaga */
  titulo: string | null;
  cidade_id: number;
  cidade_nome: string;
  bairro_id: number | null;
  bairro_nome: string | null;
  data_evento: string;
  hora_inicio: string;
  duracao_horas: string;
  valor: string | null;
  descricao: string;
  criado_em: string;
  status: string;
  sexo_desejado: string;
  vagas_desejadas: number;
  total_candidatos: number;
  total_selecionados: number;
  realizada: boolean;
  /** endereço completo - só a empresa e o(s) selecionado(s) veem */
  endereco: string | null;
  endereco_instrucoes: string | null;
};

const MINHA_VAGA_SELECT = `
  SELECT
    v.id, v.titulo, v.categoria_profissional_id, cp.nome AS categoria_nome, v.cidade_id, ci.nome AS cidade_nome,
    v.bairro_id, b.nome AS bairro_nome,
    v.data_evento, v.hora_inicio, v.duracao_horas, v.valor, v.descricao, v.criado_em, v.status, v.sexo_desejado,
    v.vagas_desejadas, v.endereco, v.endereco_instrucoes,
    (v.data_evento < CURRENT_DATE) AS realizada,
    (SELECT count(*)::int FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id) AS total_candidatos,
    (SELECT count(*)::int FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.status = 'selecionado') AS total_selecionados
  FROM vagas_profissionais v
  JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
  JOIN cidades ci ON ci.id = v.cidade_id
  LEFT JOIN bairros b ON b.id = v.bairro_id
`;

export async function listMinhasVagas(empresaId: string): Promise<MinhaVaga[]> {
  return query<MinhaVaga>(`${MINHA_VAGA_SELECT} WHERE v.empresa_id = $1 ORDER BY v.criado_em DESC`, [empresaId]);
}

export async function getVagaDaEmpresa(vagaId: string, empresaId: string): Promise<MinhaVaga | null> {
  return queryOne<MinhaVaga>(`${MINHA_VAGA_SELECT} WHERE v.id = $1 AND v.empresa_id = $2`, [vagaId, empresaId]);
}

export type CandidatoVaga = {
  profissional_id: string;
  profissional_slug: string;
  nome: string;
  foto_perfil_url: string | null;
  telefone: string | null;
  candidatado_em: string;
  /** 'candidatado' | 'selecionado' | 'recusado' */
  status: string;
  /** avaliações que as empresas deram a esse profissional (anônimas) */
  nota_media: number | null;
  total_avaliacoes: number;
  /** motivos mais citados nas avaliações, do mais para o menos citado */
  motivos: { slug: string; qtd: number }[];
};

/** Contato do profissional só é retornado pra empresa dona da vaga (join com
 * vagas_profissionais.empresa_id = $2) - segue a mesma regra do resto do
 * schema: profissional é visível pra empresa autenticada, nunca pra terceiros. */
export async function listCandidatosDaVaga(vagaId: string, empresaId: string): Promise<CandidatoVaga[]> {
  return query<CandidatoVaga>(
    `SELECT p.usuario_id AS profissional_id, p.slug AS profissional_slug, p.nome,
            CASE WHEN p.foto_perfil_url LIKE 'data:%' THEN '/api/profissional/' || p.usuario_id || '/foto?v=' || length(p.foto_perfil_url)
                 ELSE p.foto_perfil_url END AS foto_perfil_url,
            u.telefone,
            vc.criado_em AS candidatado_em, vc.status,
            (SELECT ROUND(AVG(ap.nota)::numeric, 1)::float FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS nota_media,
            (SELECT COUNT(*)::int FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS total_avaliacoes,
            (SELECT COALESCE(json_agg(json_build_object('slug', t.m, 'qtd', t.n) ORDER BY t.n DESC, t.m), '[]'::json)
               FROM (SELECT m, count(*)::int AS n FROM avaliacoes_profissional ap, unnest(ap.motivos) AS m
                      WHERE ap.profissional_id = p.usuario_id GROUP BY m ORDER BY count(*) DESC, m) t) AS motivos
     FROM vaga_candidaturas vc
     JOIN vagas_profissionais v ON v.id = vc.vaga_id AND v.empresa_id = $2
     JOIN profissionais p ON p.usuario_id = vc.profissional_id
     JOIN usuarios u ON u.id = p.usuario_id
     WHERE vc.vaga_id = $1
     ORDER BY vc.criado_em ASC`,
    [vagaId, empresaId]
  );
}

export type AvaliacaoVaga = { nota: number; comentario: string | null; motivos: string[] };

export async function getAvaliacaoDaVaga(vagaId: string, empresaId: string, profissionalId: string): Promise<AvaliacaoVaga | null> {
  return queryOne<AvaliacaoVaga>(
    `SELECT nota, comentario, motivos FROM avaliacoes_profissional WHERE vaga_id = $1 AND empresa_id = $2 AND profissional_id = $3`,
    [vagaId, empresaId, profissionalId]
  );
}

export type VagaConcluidaEmpresa = {
  id: string;
  categoria_nome: string;
  /** nome livre dado pela empresa (opcional) - ver lib/vaga.ts:nomeDaVaga */
  titulo: string | null;
  data_evento: string;
  valor: string | null;
  profissional_selecionado_nome: string | null;
  profissional_selecionado_slug: string | null;
};

// uma linha por contratação (não por vaga) - uma vaga com vagas_desejadas=3
// aparece 3 vezes aqui, uma pra cada profissional selecionado.
const VAGA_CONCLUIDA_EMPRESA_SELECT = `
  SELECT v.id, v.titulo, cp.nome AS categoria_nome, v.data_evento, v.valor,
         sel.nome AS profissional_selecionado_nome, sel.slug AS profissional_selecionado_slug
  FROM vaga_candidaturas vc
  JOIN vagas_profissionais v ON v.id = vc.vaga_id
  JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
  JOIN profissionais sel ON sel.usuario_id = vc.profissional_id
  WHERE v.empresa_id = $1 AND v.status = 'preenchida' AND vc.status = 'selecionado'
`;

/** Histórico de vagas concluídas da empresa - usado tanto no card resumido
 * (5 mais recentes) quanto na página de histórico completo (paginada). */
export async function listVagasConcluidasEmpresa(
  empresaId: string,
  { limit, offset = 0 }: { limit: number; offset?: number }
): Promise<VagaConcluidaEmpresa[]> {
  return query<VagaConcluidaEmpresa>(
    `${VAGA_CONCLUIDA_EMPRESA_SELECT} ORDER BY v.data_evento DESC LIMIT $2 OFFSET $3`,
    [empresaId, limit, offset]
  );
}

export async function countVagasConcluidasEmpresa(empresaId: string): Promise<number> {
  const row = await queryOne<{ total: string }>(
    `SELECT COUNT(*) AS total
     FROM vaga_candidaturas vc
     JOIN vagas_profissionais v ON v.id = vc.vaga_id
     WHERE v.empresa_id = $1 AND v.status = 'preenchida' AND vc.status = 'selecionado'`,
    [empresaId]
  );
  return Number(row?.total ?? 0);
}

export type VagaConcluidaProfissional = {
  id: string;
  categoria_nome: string;
  /** nome livre dado pela empresa (opcional) - ver lib/vaga.ts:nomeDaVaga */
  titulo: string | null;
  data_evento: string;
  valor: string | null;
  empresa_nome_fantasia: string;
  empresa_slug: string;
};

const VAGA_CONCLUIDA_PROFISSIONAL_SELECT = `
  SELECT v.id, v.titulo, cp.nome AS categoria_nome, v.data_evento, v.valor,
         e.nome_fantasia AS empresa_nome_fantasia, e.slug AS empresa_slug
  FROM vaga_candidaturas vc
  JOIN vagas_profissionais v ON v.id = vc.vaga_id
  JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
  JOIN empresas e ON e.usuario_id = v.empresa_id
  WHERE vc.profissional_id = $1 AND v.status = 'preenchida' AND vc.status = 'selecionado'
    AND v.data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date
`;

/** Histórico de vagas concluídas do profissional (selecionado E evento já
 * aconteceu - antes de acontecer a vaga aparece como "selecionado" em
 * destaque na lista de vagas, não aqui) - mesmo padrão do lado da
 * empresa (card resumido + página de histórico paginada). */
export async function listVagasConcluidasProfissional(
  profissionalId: string,
  { limit, offset = 0 }: { limit: number; offset?: number }
): Promise<VagaConcluidaProfissional[]> {
  return query<VagaConcluidaProfissional>(
    `${VAGA_CONCLUIDA_PROFISSIONAL_SELECT} ORDER BY v.data_evento DESC LIMIT $2 OFFSET $3`,
    [profissionalId, limit, offset]
  );
}

export async function countVagasConcluidasProfissional(profissionalId: string): Promise<number> {
  const row = await queryOne<{ total: string }>(
    `SELECT COUNT(*) AS total
     FROM vaga_candidaturas vc
     JOIN vagas_profissionais v ON v.id = vc.vaga_id
     WHERE vc.profissional_id = $1 AND v.status = 'preenchida' AND vc.status = 'selecionado'
       AND v.data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date`,
    [profissionalId]
  );
  return Number(row?.total ?? 0);
}

export type VagaPublica = {
  id: string;
  empresa_id: string;
  categoria_nome: string;
  /** nome livre dado pela empresa (opcional) - ver lib/vaga.ts:nomeDaVaga */
  titulo: string | null;
  cidade_nome: string;
  bairro_nome: string | null;
  data_evento: string;
  hora_inicio: string;
  duracao_horas: string;
  valor: string | null;
  descricao: string;
  sexo_desejado: string;
  status: string;
  vagas_desejadas: number;
  vagas_selecionadas: number;
  empresa_nome_fantasia: string;
  empresa_slug: string;
};

/** Página pública de uma vaga (link compartilhável, ver CompartilharVagaButton)
 * - visível pra qualquer visitante, sem exigir login, já que o objetivo é
 * justamente alcançar gente fora do feed normal de compatibilidade. */
export async function getVagaPublica(vagaId: string): Promise<VagaPublica | null> {
  return queryOne<VagaPublica>(
    `SELECT v.id, v.empresa_id, v.titulo, cp.nome AS categoria_nome, ci.nome AS cidade_nome, b.nome AS bairro_nome,
            v.data_evento, v.hora_inicio, v.duracao_horas, v.valor, v.descricao, v.sexo_desejado, v.status,
            v.vagas_desejadas,
            (SELECT count(*)::int FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.status = 'selecionado') AS vagas_selecionadas,
            e.nome_fantasia AS empresa_nome_fantasia, e.slug AS empresa_slug
     FROM vagas_profissionais v
     JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
     JOIN cidades ci ON ci.id = v.cidade_id
     LEFT JOIN bairros b ON b.id = v.bairro_id
     JOIN empresas e ON e.usuario_id = v.empresa_id
     WHERE v.id = $1`,
    [vagaId]
  );
}

export async function getCandidaturaStatus(vagaId: string, profissionalId: string): Promise<string | null> {
  const row = await queryOne<{ status: string }>(
    `SELECT status FROM vaga_candidaturas WHERE vaga_id = $1 AND profissional_id = $2`,
    [vagaId, profissionalId]
  );
  return row?.status ?? null;
}

/** Só os ids, pra montar app/sitemap.ts - exclui canceladas (conteúdo morto,
 * não vale a pena indexar), mantém abertas e preenchidas. */
export async function listVagaIdsParaSitemap(): Promise<string[]> {
  const rows = await query<{ id: string }>(`SELECT id FROM vagas_profissionais WHERE status <> 'cancelada' ORDER BY id`);
  return rows.map((r) => r.id);
}

/** Número do selo ao lado de "Vagas" no menu: pro profissional, em quantas
 * vagas de evento futuro ele foi selecionado MAIS as vagas compatíveis
 * publicadas depois da última vez que ele abriu a aba Vagas (mesmo critério de
 * listVagasCompativeis); pra empresa, quantas vagas ainda
 * abertas já passaram da data do evento (precisam do "fechou com alguém?").
 * cache() do React = no máximo uma consulta por requisição, mesmo com o layout
 * raiz e o layout do painel pedindo o mesmo número. */
export const getVagasBadgeCount = cache(async (tipo: "profissional" | "empresa", usuarioId: string): Promise<number> => {
  const hoje = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
  const row =
    tipo === "profissional"
      ? await queryOne<{ n: number }>(
          `SELECT
             (SELECT count(*)::int
                FROM vaga_candidaturas vc JOIN vagas_profissionais v ON v.id = vc.vaga_id
               WHERE vc.profissional_id = $1 AND vc.status = 'selecionado' AND v.data_evento >= ${hoje})
             +
             (SELECT count(*)::int
                FROM vagas_profissionais v
                JOIN cidades ci ON ci.id = v.cidade_id
                JOIN profissionais p ON p.usuario_id = $1
                LEFT JOIN bairros pb ON pb.id = p.bairro_id
                LEFT JOIN cidades pci ON pci.id = pb.cidade_id
               WHERE v.criado_em > p.vagas_vistas_em
                 AND NOT EXISTS (SELECT 1 FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.profissional_id = $1)
                 AND (v.status = 'aberta'
                 AND v.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date
                 AND pci.estado = ci.estado
                 AND (v.sexo_desejado = 'indiferente' OR v.sexo_desejado = p.sexo)
                 AND EXISTS (
                   SELECT 1 FROM profissional_categorias pc WHERE pc.profissional_id = $1 AND pc.categoria_id = v.categoria_profissional_id
                 ))) AS n`,
          [usuarioId]
        )
      : await queryOne<{ n: number }>(
          `SELECT count(*)::int AS n FROM vagas_profissionais
           WHERE empresa_id = $1 AND status = 'aberta' AND data_evento < ${hoje}`,
          [usuarioId]
        );
  return row?.n ?? 0;
});

/** Endereço completo da vaga - só retorna se o profissional está selecionado. */
export async function getEnderecoVagaSelecionado(
  vagaId: string,
  profissionalId: string
): Promise<{ endereco: string | null; endereco_instrucoes: string | null } | null> {
  return queryOne(
    `SELECT v.endereco, v.endereco_instrucoes
       FROM vagas_profissionais v
       JOIN vaga_candidaturas vc ON vc.vaga_id = v.id AND vc.profissional_id = $2 AND vc.status = 'selecionado'
      WHERE v.id = $1`,
    [vagaId, profissionalId]
  );
}
