"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getUsoPropostas } from "@/lib/data/propostas";
import {
  CATEGORIAS_PROPOSTA,
  DADOS_PROPOSTA_VAZIOS,
  VALIDADE_PADRAO_DIAS,
  categoriaPropostaValida,
  modeloDaProposta,
} from "@/lib/propostas";

export type PropostaActionState = { error?: string; ok?: boolean } | undefined;

async function sessaoEmpresa() {
  const s = await getSession();
  return s && s.tipo === "empresa" ? s : null;
}

const texto = (max: number) => z.string().trim().max(max);
const data = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const hora = z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]);

/** Cria uma proposta a partir do modelo da categoria (respeita o limite do plano Grátis). */
export async function criarProposta(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");

  const uso = await getUsoPropostas(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/propostas?limite=1");

  const escolhida = String(formData.get("modelo") ?? "generico");
  const categoria = categoriaPropostaValida(escolhida) ? escolhida : "generico";
  const modelo = modeloDaProposta(categoria);

  // validade sugerida: hoje + 7 dias (data de Brasília)
  const validade = await queryOne<{ d: string }>(
    `SELECT to_char((now() AT TIME ZONE 'America/Sao_Paulo')::date + $1::int, 'YYYY-MM-DD') AS d`,
    [VALIDADE_PADRAO_DIAS]
  );

  const nova = await queryOne<{ id: string }>(
    `INSERT INTO propostas (empresa_id, titulo, categoria, dados, itens, secoes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [
      session.usuarioId,
      `${CATEGORIAS_PROPOSTA[categoria].nome} (nova)`,
      categoria,
      JSON.stringify({ ...DADOS_PROPOSTA_VAZIOS, validade: validade?.d ?? "" }),
      JSON.stringify(modelo.itens),
      JSON.stringify(modelo.secoes),
    ]
  );
  revalidatePath("/painel/propostas");
  redirect(`/painel/propostas/${nova!.id}`);
}

const salvarSchema = z.object({
  titulo: texto(180).min(1, "Dê um nome à proposta."),
  dados: z.object({
    clienteNome: texto(180),
    clienteWhatsapp: texto(30),
    clienteEmail: texto(160),
    dataEvento: data,
    horaInicio: hora,
    horaFim: hora,
    convidados: texto(10),
    localEvento: texto(300),
    desconto: texto(20),
    sinal: texto(20),
    sinalPrazo: data,
    restantePrazo: data,
    validade: data,
  }),
  itens: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        descricao: texto(200),
        quantidade: texto(10),
        valorUnit: texto(20),
      })
    )
    .max(40),
  secoes: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        titulo: texto(120),
        texto: z.string().max(4000),
      })
    )
    .max(20),
});

export async function salvarProposta(id: string, payload: unknown): Promise<PropostaActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = salvarSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const r = await queryOne<{ id: string }>(
    `UPDATE propostas SET titulo = $3, dados = $4, itens = $5, secoes = $6, atualizado_em = now()
      WHERE id = $1 AND empresa_id = $2 RETURNING id`,
    [id, session.usuarioId, parsed.data.titulo, JSON.stringify(parsed.data.dados), JSON.stringify(parsed.data.itens), JSON.stringify(parsed.data.secoes)]
  );
  if (!r) return { error: "Proposta não encontrada." };
  revalidatePath("/painel/propostas");
  return { ok: true };
}

const STATUS_OK = ["rascunho", "enviada", "aceita", "recusada"];

export async function mudarStatusProposta(id: string, status: string): Promise<PropostaActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  if (!STATUS_OK.includes(status)) return { error: "Status inválido." };
  await query(`UPDATE propostas SET status = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, status]);
  revalidatePath("/painel/propostas");
  return { ok: true };
}

export async function excluirProposta(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  const id = String(formData.get("id") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) await query(`DELETE FROM propostas WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId]);
  revalidatePath("/painel/propostas");
  redirect("/painel/propostas");
}
