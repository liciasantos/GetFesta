import { query, queryOne } from "@/lib/db";
import type { LocalAnuncio } from "@/lib/anuncios";

export type Anuncio = {
  id: string;
  anunciante: string;
  titulo: string;
  texto: string | null;
  botao_label: string;
  url: string;
  imagem: string | null;
};

export type AnuncioAdmin = Anuncio & {
  locais: LocalAnuncio[];
  inicio_em: string | null;
  fim_em: string | null;
  ativo: boolean;
  ordem: number;
  cliques30: number;
  cliquesTotal: number;
  visualizacoes30: number;
};

const CAMPOS = `a.id, a.anunciante, a.titulo, a.texto, a.botao_label, a.url, a.imagem`;

/** Versão pública: a imagem em base64 vira uma URL (/api/anuncio/<id>/imagem) pra não inflar o HTML das páginas. */
const CAMPOS_PUBLICOS = `a.id, a.anunciante, a.titulo, a.texto, a.botao_label, a.url,
  CASE WHEN a.imagem LIKE 'data:%' THEN '/api/anuncio/' || a.id || '/imagem?v=' || length(a.imagem) ELSE a.imagem END AS imagem`;

/** Anúncios no ar para um local, na ordem do admin (no máximo 3). "Hoje" no
 * horário de Brasília. */
export async function listAnunciosAtivos(
  local: LocalAnuncio,
  limite = 3,
): Promise<Anuncio[]> {
  return query<Anuncio>(
    `SELECT ${CAMPOS_PUBLICOS}
       FROM anuncios a
      WHERE a.ativo
        AND $1 = ANY(a.locais)
        AND (a.inicio_em IS NULL OR a.inicio_em <= (now() AT TIME ZONE 'America/Sao_Paulo')::date)
        AND (a.fim_em IS NULL OR a.fim_em >= (now() AT TIME ZONE 'America/Sao_Paulo')::date)
      ORDER BY a.ordem, a.criado_em
      LIMIT $2`,
    [local, limite],
  );
}

/** Uma visualização por anúncio exibido. Nunca lança erro (não pode derrubar
 * a página). */
export async function registrarVisualizacoesAnuncios(
  ids: string[],
  local: LocalAnuncio,
): Promise<void> {
  if (ids.length === 0) return;
  try {
    await query(
      `INSERT INTO anuncio_eventos (anuncio_id, tipo, local) SELECT unnest($1::uuid[]), 'visualizacao', $2`,
      [ids, local],
    );
  } catch (err) {
    console.error("Falha ao registrar visualização de anúncio:", err);
  }
}

export async function listAnunciosAdmin(): Promise<AnuncioAdmin[]> {
  return query<AnuncioAdmin>(
    `SELECT ${CAMPOS}, a.locais, a.ativo, a.ordem,
            to_char(a.inicio_em, 'YYYY-MM-DD') AS inicio_em, to_char(a.fim_em, 'YYYY-MM-DD') AS fim_em,
            COALESCE(ev.cliques30, 0)::int AS "cliques30",
            COALESCE(ev.cliques_total, 0)::int AS "cliquesTotal",
            COALESCE(ev.visualizacoes30, 0)::int AS "visualizacoes30"
       FROM anuncios a
       LEFT JOIN (
         SELECT anuncio_id,
                count(*) FILTER (WHERE tipo = 'clique' AND criado_em > now() - interval '30 days') AS cliques30,
                count(*) FILTER (WHERE tipo = 'clique') AS cliques_total,
                count(*) FILTER (WHERE tipo = 'visualizacao' AND criado_em > now() - interval '30 days') AS visualizacoes30
           FROM anuncio_eventos GROUP BY anuncio_id
       ) ev ON ev.anuncio_id = a.id
      ORDER BY a.ordem, a.criado_em`,
  );
}

export async function getAnuncioAdmin(
  id: string,
): Promise<AnuncioAdmin | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return queryOne<AnuncioAdmin>(
    `SELECT ${CAMPOS}, a.locais, a.ativo, a.ordem,
            to_char(a.inicio_em, 'YYYY-MM-DD') AS inicio_em, to_char(a.fim_em, 'YYYY-MM-DD') AS fim_em,
            0 AS "cliques30", 0 AS "cliquesTotal", 0 AS "visualizacoes30"
       FROM anuncios a WHERE a.id = $1`,
    [id],
  );
}
