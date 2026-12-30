import { query, queryOne } from "@/lib/db";
import { tokenValido, type AceiteEmpresaContrato, type AssinaturaContrato } from "@/lib/assinatura";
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
  tokenAssinatura: string | null;
  assinadoEm: Date | null;
  assinatura: AssinaturaContrato | null;
  aceiteEmpresa: AceiteEmpresaContrato | null;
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
    token_assinatura: string | null;
    assinado_em: Date | null;
    assinatura: AssinaturaContrato | null;
    aceite_empresa: AceiteEmpresaContrato | null;
  }>(`SELECT id, titulo, categoria, status, dados, clausulas, token_assinatura, assinado_em, assinatura, aceite_empresa FROM contratos WHERE id = $1 AND empresa_id = $2`, [id, empresaId]);
  if (!r) return null;
  return {
    tokenAssinatura: r.token_assinatura,
    assinadoEm: r.assinado_em,
    assinatura: r.assinatura,
    aceiteEmpresa: r.aceite_empresa,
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

/** Contrato aberto pelo link de assinatura (o token é o acesso). Traz também os dados da empresa. */
export type ContratoPublico = ContratoCompleto & { empresaId: string };

export async function getContratoPorToken(token: string): Promise<{ contrato: ContratoPublico; empresa: DadosEmpresaContrato } | null> {
  if (!tokenValido(token)) return null;
  const r = await queryOne<{ id: string; empresa_id: string }>(`SELECT id, empresa_id FROM contratos
      WHERE token_assinatura = $1 AND (assinado_em IS NOT NULL OR token_expira_em IS NULL OR token_expira_em > now())`, [token]);
  if (!r) return null;
  const [contrato, empresa] = await Promise.all([getContrato(r.id, r.empresa_id), getDadosEmpresaContrato(r.empresa_id)]);
  if (!contrato || !empresa) return null;
  return { contrato: { ...contrato, empresaId: r.empresa_id }, empresa };
}

export type EventoContrato = { tipo: string; ip: string | null; criadoEm: Date };

export async function listEventosContrato(contratoId: string, empresaId: string): Promise<EventoContrato[]> {
  const rows = await query<{ tipo: string; ip: string | null; criado_em: Date }>(
    `SELECT e.tipo, e.ip, e.criado_em FROM contrato_eventos e JOIN contratos c ON c.id = e.contrato_id
      WHERE e.contrato_id = $1 AND c.empresa_id = $2 ORDER BY e.criado_em DESC LIMIT 12`,
    [contratoId, empresaId]
  );
  return rows.map((r) => ({ tipo: r.tipo, ip: r.ip, criadoEm: r.criado_em }));
}

/** Slugs das categorias que a empresa escolheu no perfil (para sugerir os modelos certos). */
export async function getSlugsCategoriasEmpresa(empresaId: string): Promise<string[]> {
  const rows = await query<{ slug: string }>(
    `SELECT c.slug FROM empresa_categorias ec JOIN categorias c ON c.id = ec.categoria_id WHERE ec.empresa_id = $1 ORDER BY c.id`,
    [empresaId]
  );
  return rows.map((r) => r.slug);
}

/** Importar contrato (Word/PDF) é dos planos Light e Completo, com assinatura ativa e dentro do prazo. */
export async function getPermissaoImportarContrato(empresaId: string): Promise<{ permitido: boolean; plano: string }> {
  const a = await queryOne<{ tipo: string; nome: string }>(
    `SELECT pl.tipo::text AS tipo, pl.nome
       FROM assinaturas a JOIN planos pl ON pl.id = a.plano_id
      WHERE a.usuario_id = $1 AND a.status = 'ativa' AND (a.fim_em IS NULL OR a.fim_em > now())
        AND pl.tipo::text IN ('empresa_leads', 'empresa_completo')
      ORDER BY a.criado_em DESC LIMIT 1`,
    [empresaId]
  );
  return { permitido: !!a, plano: a?.nome ?? "Grátis" };
}

/** Recursos de conveniência (modelos e repetir vaga em várias datas, importar contrato) são dos planos Light e Completo. */
export async function empresaTemPlanoPago(empresaId: string): Promise<boolean> {
  return (await getPermissaoImportarContrato(empresaId)).permitido;
}
