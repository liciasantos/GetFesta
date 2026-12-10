"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  CATEGORIAS_CONTRATO,
  DADOS_VAZIOS,
  categoriaValida,
  clausulasDoModelo,
  novoIdClausula,
  type Clausula,
} from "@/lib/contratos";
import { getUsoContratos } from "@/lib/data/contratos";

export type ContratoActionState = { error?: string; ok?: boolean } | undefined;

async function sessaoEmpresa() {
  const s = await getSession();
  return s && s.tipo === "empresa" ? s : null;
}

const texto = (max: number) => z.string().trim().max(max);

// ---- dados da empresa que entram nos contratos ----
const dadosEmpresaSchema = z.object({
  endereco: texto(300),
  representante: texto(120),
  pagamentoInfo: texto(400),
  foro: texto(120),
  instagram: texto(100),
  site: texto(150),
  telefone: texto(20),
});

export async function salvarDadosEmpresaContrato(
  _prev: ContratoActionState,
  formData: FormData
): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = dadosEmpresaSchema.safeParse({
    endereco: formData.get("endereco") ?? "",
    representante: formData.get("representante") ?? "",
    pagamentoInfo: formData.get("pagamentoInfo") ?? "",
    foro: formData.get("foro") ?? "",
    instagram: formData.get("instagram") ?? "",
    site: formData.get("site") ?? "",
    telefone: formData.get("telefone") ?? "",
  });
  if (!parsed.success) return { error: "Algum campo passou do tamanho permitido." };
  const d = parsed.data;
  await query(
    `INSERT INTO contrato_empresa_dados (empresa_id, endereco, representante, pagamento_info, foro, instagram, site, telefone, atualizado_em)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now())
     ON CONFLICT (empresa_id) DO UPDATE
       SET endereco = EXCLUDED.endereco, representante = EXCLUDED.representante,
           pagamento_info = EXCLUDED.pagamento_info, foro = EXCLUDED.foro,
           instagram = EXCLUDED.instagram, site = EXCLUDED.site, telefone = EXCLUDED.telefone, atualizado_em = now()`,
    [session.usuarioId, d.endereco || null, d.representante || null, d.pagamentoInfo || null, d.foro || null, d.instagram || null, d.site || null, d.telefone || null]
  );
  revalidatePath("/painel/contratos");
  return { ok: true };
}

// ---- criar contrato a partir de um modelo ----
export async function criarContrato(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");

  const uso = await getUsoContratos(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/contratos?limite=1");

  const modelo = String(formData.get("modelo") ?? "generico");
  let categoria = "generico" as keyof typeof CATEGORIAS_CONTRATO;
  let clausulas: Clausula[];
  let titulo: string;

  if (modelo.startsWith("meu:")) {
    const salvo = await queryOne<{ nome: string; categoria: string; clausulas: Clausula[] }>(
      `SELECT nome, categoria, clausulas FROM contrato_modelos WHERE id = $1 AND empresa_id = $2`,
      [modelo.slice(4), session.usuarioId]
    );
    if (!salvo) redirect("/painel/contratos");
    categoria = categoriaValida(salvo.categoria) ? salvo.categoria : "generico";
    clausulas = salvo.clausulas.map((c) => ({ ...c, id: novoIdClausula() }));
    titulo = salvo.nome;
  } else {
    categoria = categoriaValida(modelo) ? modelo : "generico";
    clausulas = clausulasDoModelo(categoria);
    titulo = `${CATEGORIAS_CONTRATO[categoria].nome} (novo)`;
  }

  const novo = await queryOne<{ id: string }>(
    `INSERT INTO contratos (empresa_id, titulo, categoria, dados, clausulas) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [session.usuarioId, titulo, categoria, JSON.stringify(DADOS_VAZIOS), JSON.stringify(clausulas)]
  );
  revalidatePath("/painel/contratos");
  redirect(`/painel/contratos/${novo!.id}`);
}

// ---- salvar edição ----
const dadosSchema = z.object({
  clienteNome: texto(180),
  clienteCpf: texto(20),
  clienteWhatsapp: texto(30),
  clienteEndereco: texto(300),
  dataEvento: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  horaInicio: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
  horaFim: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
  convidados: texto(10),
  localEvento: texto(300),
  servicos: texto(1500),
  valorTotal: texto(20),
  sinal: texto(20),
  sinalPrazo: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  restantePrazo: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
});

const salvarSchema = z.object({
  titulo: texto(180).min(1, "Dê um nome ao contrato."),
  dados: dadosSchema,
  clausulas: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        titulo: texto(120),
        texto: z.string().max(6000),
      })
    )
    .max(40),
});

export async function salvarContrato(id: string, payload: unknown): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = salvarSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const r = await queryOne<{ id: string }>(
    `UPDATE contratos SET titulo = $3, dados = $4, clausulas = $5, atualizado_em = now()
      WHERE id = $1 AND empresa_id = $2 RETURNING id`,
    [id, session.usuarioId, parsed.data.titulo, JSON.stringify(parsed.data.dados), JSON.stringify(parsed.data.clausulas)]
  );
  if (!r) return { error: "Contrato não encontrado." };
  revalidatePath("/painel/contratos");
  return { ok: true };
}

const STATUS_OK = ["rascunho", "enviado", "assinado"];

export async function mudarStatusContrato(id: string, status: string): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  if (!STATUS_OK.includes(status)) return { error: "Status inválido." };
  await query(`UPDATE contratos SET status = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, status]);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

export async function excluirContrato(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  await query(`DELETE FROM contratos WHERE id = $1 AND empresa_id = $2`, [String(formData.get("id") ?? ""), session.usuarioId]);
  revalidatePath("/painel/contratos");
  redirect("/painel/contratos");
}

// ---- meus modelos ----
export async function salvarComoModelo(id: string, nome: string): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const limpo = nome.trim().slice(0, 120);
  if (!limpo) return { error: "Dê um nome ao modelo." };
  const c = await queryOne<{ categoria: string; clausulas: Clausula[] }>(
    `SELECT categoria, clausulas FROM contratos WHERE id = $1 AND empresa_id = $2`,
    [id, session.usuarioId]
  );
  if (!c) return { error: "Contrato não encontrado." };
  const total = await queryOne<{ n: string }>(`SELECT count(*)::text AS n FROM contrato_modelos WHERE empresa_id = $1`, [session.usuarioId]);
  if (Number(total?.n ?? 0) >= 20) return { error: "Você já tem 20 modelos salvos. Exclua algum para salvar outro." };
  await query(`INSERT INTO contrato_modelos (empresa_id, nome, categoria, clausulas) VALUES ($1,$2,$3,$4)`, [
    session.usuarioId,
    limpo,
    c.categoria,
    JSON.stringify(c.clausulas),
  ]);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

export async function excluirModelo(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  await query(`DELETE FROM contrato_modelos WHERE id = $1 AND empresa_id = $2`, [String(formData.get("id") ?? ""), session.usuarioId]);
  revalidatePath("/painel/contratos");
}
