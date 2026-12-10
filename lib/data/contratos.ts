import { query, queryOne } from "@/lib/db";
import {
  DADOS_VAZIOS,
  LIMITE_CONTRATOS_GRATIS_MES,
  type CategoriaContrato,
  type Clausula,
  type DadosContrato,
  type DadosEmpresaContrato,
  type StatusContrato,
} from "@/lib/contratos";

export async function getDadosEmpresaContrato(empresaId: string): Promise<DadosEmpresaContrato | null> {
  const r = await queryOne<{
    razao_social: string;
    nome_fantasia: string;
    cnpj: string;
    logo_url: string | null;
    endereco: string | null;
    representante: string | null;
    pagamento_info: string | null;
    foro: string | null;
    instagram: string | null;
    site: string | null;
    telefone: string | null;
  }>(
    `SELECT e.razao_social, e.nome_fantasia, e.cnpj, e.logo_url,
            d.endereco, d.representante, d.pagamento_info, d.foro,
            COALESCE(NULLIF(d.instagram, ''), e.instagram) AS instagram,
            d.site,
            COALESCE(NULLIF(d.telefone, ''), e.telefone_contato) AS telefone
       FROM empresas e
       LEFT JOIN contrato_empresa_dados d ON d.empresa_id = e.usuario_id
      WHERE e.usuario_id = $1`,
    [empresaId]
  );
  if (!r) return null;
  return {
    razaoSocial: r.razao_social,
    nomeFantasia: r.nome_fantasia,
    cnpj: r.cnpj,
    logoUrl: r.logo_url,
    endereco: r.endereco ?? "",
    representante: r.representante ?? "",
    pagamentoInfo: r.pagamento_info ?? "",
    foro: r.foro ?? "",
    instagram: r.instagram ?? "",
    site: r.site ?? "",
    telefone: r.telefone ?? "",
  };
}

export type ContratoResumo = {
  id: string;
  titulo: string;
  categoria: CategoriaContrato;
  status: StatusContrato;
  clienteNome: string;
  dataEvento: string;
  valorTotal: string;
  atualizadoEm: Date;
};

export async function listContratos(empresaId: string): Promise<ContratoResumo[]> {
  const rows = await query<{
    id: string;
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosContrato>;
    atualizado_em: Date;
  }>(`SELECT id, titulo, categoria, status, dados, atualizado_em FROM contratos WHERE empresa_id = $1 ORDER BY atualizado_em DESC LIMIT 100`, [empresaId]);
  return rows.map((r) => ({
    id: r.id,
    titulo: r.titulo,
    categoria: r.categoria as CategoriaContrato,
    status: r.status as StatusContrato,
    clienteNome: r.dados?.clienteNome ?? "",
    dataEvento: r.dados?.dataEvento ?? "",
    valorTotal: r.dados?.valorTotal ?? "",
    atualizadoEm: r.atualizado_em,
  }));
}

export type ContratoCompleto = {
  id: string;
  titulo: string;
  categoria: CategoriaContrato;
  status: StatusContrato;
  dados: DadosContrato;
  clausulas: Clausula[];
};

export async function getContrato(id: string, empresaId: string): Promise<ContratoCompleto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await queryOne<{
    id: string;
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosContrato>;
    clausulas: Clausula[];
  }>(`SELECT id, titulo, categoria, status, dados, clausulas FROM contratos WHERE id = $1 AND empresa_id = $2`, [id, empresaId]);
  if (!r) return null;
  return {
    id: r.id,
    titulo: r.titulo,
    categoria: r.categoria as CategoriaContrato,
    status: r.status as StatusContrato,
    dados: { ...DADOS_VAZIOS, ...r.dados },
    clausulas: r.clausulas,
  };
}

export type ModeloSalvo = { id: string; nome: string; categoria: CategoriaContrato };

export async function listModelosSalvos(empresaId: string): Promise<ModeloSalvo[]> {
  const rows = await query<{ id: string; nome: string; categoria: string }>(
    `SELECT id, nome, categoria FROM contrato_modelos WHERE empresa_id = $1 ORDER BY criado_em DESC`,
    [empresaId]
  );
  return rows.map((r) => ({ id: r.id, nome: r.nome, categoria: r.categoria as CategoriaContrato }));
}

export type UsoContratos = { usados: number; limite: number | null; plano: string };

/** Plano Grátis (ou sem assinatura) cria até LIMITE_CONTRATOS_GRATIS_MES por
 * mês; planos pagos, sem limite. Mesma regra de "plano atual" do resto do
 * site: assinatura mais recente. */
export async function getUsoContratos(empresaId: string): Promise<UsoContratos> {
  const [assinatura, uso] = await Promise.all([
    queryOne<{ tipo: string; nome: string }>(
      `SELECT pl.tipo::text AS tipo, pl.nome FROM assinaturas a JOIN planos pl ON pl.id = a.plano_id
        WHERE a.usuario_id = $1 ORDER BY a.criado_em DESC LIMIT 1`,
      [empresaId]
    ),
    queryOne<{ total: string }>(
      `SELECT count(*)::text AS total FROM contratos
        WHERE empresa_id = $1
          AND date_trunc('month', criado_em AT TIME ZONE 'America/Sao_Paulo') = date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')`,
      [empresaId]
    ),
  ]);
  const gratis = !assinatura || assinatura.tipo === "empresa_gratis";
  return {
    usados: Number(uso?.total ?? 0),
    limite: gratis ? LIMITE_CONTRATOS_GRATIS_MES : null,
    plano: assinatura?.nome ?? "Grátis",
  };
}
