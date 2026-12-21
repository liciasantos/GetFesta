import { query, queryOne } from "@/lib/db";
import type { CategoriaContrato } from "@/lib/contratos";
import {
  DADOS_PROPOSTA_VAZIOS,
  LIMITE_PROPOSTAS_GRATIS_MES,
  calcularTotais,
  type DadosProposta,
  type ItemProposta,
  type Secao,
  type StatusProposta,
} from "@/lib/propostas";

export type PropostaResumo = {
  id: string;
  titulo: string;
  categoria: CategoriaContrato;
  status: StatusProposta;
  clienteNome: string;
  dataEvento: string;
  total: number | null;
  atualizadoEm: Date;
};

export async function listPropostas(empresaId: string): Promise<PropostaResumo[]> {
  const rows = await query<{
    id: string;
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosProposta>;
    itens: ItemProposta[];
    atualizado_em: Date;
  }>(`SELECT id, titulo, categoria, status, dados, itens, atualizado_em FROM propostas WHERE empresa_id = $1 ORDER BY atualizado_em DESC LIMIT 100`, [empresaId]);
  return rows.map((r) => {
    const itens = Array.isArray(r.itens) ? r.itens : [];
    const temValor = itens.some((i) => i.valorUnit && i.valorUnit.trim() !== "");
    return {
      id: r.id,
      titulo: r.titulo,
      categoria: r.categoria as CategoriaContrato,
      status: r.status as StatusProposta,
      clienteNome: r.dados?.clienteNome ?? "",
      dataEvento: r.dados?.dataEvento ?? "",
      total: temValor ? calcularTotais(itens, r.dados?.desconto ?? "").total : null,
      atualizadoEm: r.atualizado_em,
    };
  });
}

export type PropostaCompleta = {
  id: string;
  titulo: string;
  categoria: CategoriaContrato;
  status: StatusProposta;
  dados: DadosProposta;
  itens: ItemProposta[];
  secoes: Secao[];
};

export async function getProposta(id: string, empresaId: string): Promise<PropostaCompleta | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await queryOne<{
    id: string;
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosProposta>;
    itens: ItemProposta[];
    secoes: Secao[];
  }>(`SELECT id, titulo, categoria, status, dados, itens, secoes FROM propostas WHERE id = $1 AND empresa_id = $2`, [id, empresaId]);
  if (!r) return null;
  return {
    id: r.id,
    titulo: r.titulo,
    categoria: r.categoria as CategoriaContrato,
    status: r.status as StatusProposta,
    dados: { ...DADOS_PROPOSTA_VAZIOS, ...r.dados },
    itens: Array.isArray(r.itens) ? r.itens : [],
    secoes: Array.isArray(r.secoes) ? r.secoes : [],
  };
}

export type UsoPropostas = { usados: number; limite: number | null; plano: string };

/** Plano Grátis (ou sem assinatura) cria até LIMITE_PROPOSTAS_GRATIS_MES por mês;
 * planos pagos, sem limite. Mesma regra de "plano atual" dos contratos. */
export async function getUsoPropostas(empresaId: string): Promise<UsoPropostas> {
  const [assinatura, uso] = await Promise.all([
    queryOne<{ tipo: string; nome: string }>(
      `SELECT pl.tipo::text AS tipo, pl.nome FROM assinaturas a JOIN planos pl ON pl.id = a.plano_id
        WHERE a.usuario_id = $1 ORDER BY a.criado_em DESC LIMIT 1`,
      [empresaId]
    ),
    queryOne<{ total: string }>(
      `SELECT count(*)::text AS total FROM propostas
        WHERE empresa_id = $1
          AND date_trunc('month', criado_em AT TIME ZONE 'America/Sao_Paulo') = date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')`,
      [empresaId]
    ),
  ]);
  const gratis = !assinatura || assinatura.tipo === "empresa_gratis";
  return {
    usados: Number(uso?.total ?? 0),
    limite: gratis ? LIMITE_PROPOSTAS_GRATIS_MES : null,
    plano: assinatura?.nome ?? "Grátis",
  };
}

export type LinkProposta = {
  token: string | null;
  /** textos já formatados (dd/mm/aaaa às hh:mm, horário de Brasília) */
  visualizadaEm: string | null;
  aceitaEm: string | null;
  aceiteNome: string | null;
  recusadaEm: string | null;
  recusaMotivo: string | null;
  contratoId: string | null;
};

const FORMATO_DATA_HORA = `'DD/MM/YYYY "às" HH24:MI'`;

/** Situação do link público da proposta (para a tela da empresa). */
export async function getLinkProposta(id: string, empresaId: string): Promise<LinkProposta> {
  const r = await queryOne<{
    token: string | null;
    visualizada: string | null;
    aceita: string | null;
    aceite_nome: string | null;
    recusada: string | null;
    recusa_motivo: string | null;
    contrato_id: string | null;
  }>(
    `SELECT token,
            to_char(visualizada_em AT TIME ZONE 'America/Sao_Paulo', ${FORMATO_DATA_HORA}) AS visualizada,
            to_char(aceita_em AT TIME ZONE 'America/Sao_Paulo', ${FORMATO_DATA_HORA}) AS aceita,
            aceite->>'nome' AS aceite_nome,
            to_char(recusada_em AT TIME ZONE 'America/Sao_Paulo', ${FORMATO_DATA_HORA}) AS recusada,
            recusa_motivo, contrato_id
       FROM propostas WHERE id = $1 AND empresa_id = $2`,
    [id, empresaId]
  );
  return {
    token: r?.token ?? null,
    visualizadaEm: r?.visualizada ?? null,
    aceitaEm: r?.aceita ?? null,
    aceiteNome: r?.aceite_nome ?? null,
    recusadaEm: r?.recusada ?? null,
    recusaMotivo: r?.recusa_motivo ?? null,
    contratoId: r?.contrato_id ?? null,
  };
}

export type PropostaPublica = PropostaCompleta & {
  empresaId: string;
  cnpj: string;
  vencida: boolean;
  aceitaEm: string | null;
  aceiteNome: string | null;
  recusadaEm: string | null;
};

/** Proposta aberta pelo link do cliente (sem login). Só devolve se o token existe. */
export async function getPropostaPorToken(token: string): Promise<PropostaPublica | null> {
  if (!/^[A-Za-z0-9_-]{20,48}$/.test(token)) return null;
  const r = await queryOne<{
    id: string;
    empresa_id: string;
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosProposta>;
    itens: ItemProposta[];
    secoes: Secao[];
    cnpj: string;
    vencida: boolean;
    aceita: string | null;
    aceite_nome: string | null;
    recusada: string | null;
  }>(
    `SELECT p.id, p.empresa_id, p.titulo, p.categoria, p.status, p.dados, p.itens, p.secoes, e.cnpj,
            (COALESCE(p.dados->>'validade', '') <> ''
              AND (p.dados->>'validade')::date < (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS vencida,
            to_char(p.aceita_em AT TIME ZONE 'America/Sao_Paulo', ${FORMATO_DATA_HORA}) AS aceita,
            p.aceite->>'nome' AS aceite_nome,
            to_char(p.recusada_em AT TIME ZONE 'America/Sao_Paulo', ${FORMATO_DATA_HORA}) AS recusada
       FROM propostas p JOIN empresas e ON e.usuario_id = p.empresa_id
      WHERE p.token = $1`,
    [token]
  );
  if (!r) return null;
  return {
    id: r.id,
    empresaId: r.empresa_id,
    cnpj: r.cnpj,
    titulo: r.titulo,
    categoria: r.categoria as CategoriaContrato,
    status: r.status as StatusProposta,
    dados: { ...DADOS_PROPOSTA_VAZIOS, ...r.dados },
    itens: Array.isArray(r.itens) ? r.itens : [],
    secoes: Array.isArray(r.secoes) ? r.secoes : [],
    vencida: r.vencida,
    aceitaEm: r.aceita,
    aceiteNome: r.aceite_nome,
    recusadaEm: r.recusada,
  };
}
