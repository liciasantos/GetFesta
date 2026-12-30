"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import { lerValor } from "@/lib/contratos";

export type CatalogoState = { ok?: boolean; error?: string } | undefined;

const LIMITE_ITENS = 60;

async function empresaLight() {
  const s = await getSession();
  if (!s || s.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  if (!(await empresaTemPlanoPago(s.usuarioId))) return null;
  return s;
}

function ler(formData: FormData): { nome: string; preco: number | null } | { error: string } {
  const nome = String(formData.get("nome") ?? "").trim().replace(/\s+/g, " ");
  if (nome.length < 2) return { error: "Dê um nome ao serviço (ex.: Recreação por 2 horas)." };
  if (nome.length > 120) return { error: "Use até 120 caracteres no nome." };
  const bruto = String(formData.get("preco") ?? "").trim();
  const preco = bruto === "" ? null : lerValor(bruto);
  if (bruto !== "" && (preco === null || preco > 1_000_000)) return { error: "Informe um preço válido (ex.: 800 ou 800,50)." };
  return { nome, preco };
}

/** Novo serviço no catálogo (planos Light e Completo). */
export async function criarItemCatalogo(_prev: CatalogoState, formData: FormData): Promise<CatalogoState> {
  const s = await empresaLight();
  if (!s) return { error: "O catálogo de serviços está nos planos Light e Completo." };
  const v = ler(formData);
  if ("error" in v) return v;
  const total = await queryOne<{ n: string }>(`SELECT count(*)::text AS n FROM empresa_catalogo WHERE empresa_id = $1`, [s.usuarioId]);
  if (Number(total?.n ?? 0) >= LIMITE_ITENS) return { error: `Você já tem ${LIMITE_ITENS} serviços no catálogo. Exclua algum para incluir outro.` };
  await query(`INSERT INTO empresa_catalogo (empresa_id, nome, preco) VALUES ($1,$2,$3)`, [s.usuarioId, v.nome, v.preco]);
  revalidatePath("/painel/catalogo");
  return { ok: true };
}

export async function salvarItemCatalogo(formData: FormData): Promise<void> {
  const s = await empresaLight();
  if (!s) redirect("/painel/catalogo");
  const id = String(formData.get("id") ?? "");
  const v = ler(formData);
  if (!/^[0-9a-f-]{36}$/i.test(id) || "error" in v) redirect("/painel/catalogo");
  await query(`UPDATE empresa_catalogo SET nome = $3, preco = $4 WHERE id = $1 AND empresa_id = $2`, [id, s.usuarioId, v.nome, v.preco]);
  revalidatePath("/painel/catalogo");
}

export async function excluirItemCatalogo(formData: FormData): Promise<void> {
  const s = await empresaLight();
  if (!s) redirect("/painel/catalogo");
  const id = String(formData.get("id") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) await query(`DELETE FROM empresa_catalogo WHERE id = $1 AND empresa_id = $2`, [id, s.usuarioId]);
  revalidatePath("/painel/catalogo");
}
