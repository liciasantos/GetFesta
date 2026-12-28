"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getVagaDaEmpresa } from "@/lib/data/vagas";
import { inicialDaVaga } from "@/lib/vaga-inicial";
import { empresaTemPlanoPago } from "@/lib/data/contratos";

export type ModeloVagaState = { ok?: boolean; error?: string } | undefined;

const LIMITE_MODELOS = 20;

/** Empresa guarda os dados de uma vaga como modelo, para publicar de novo só trocando a data. */
export async function salvarVagaComoModelo(vagaId: string, _prev: ModeloVagaState, formData: FormData): Promise<ModeloVagaState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };
  if (!(await empresaTemPlanoPago(session.usuarioId))) return { error: "Modelos de vaga estão nos planos Light e Completo." };
  const nome = String(formData.get("nome") ?? "").trim().replace(/\s+/g, " ");
  if (nome.length < 2) return { error: "Dê um nome ao modelo (ex.: Garçom casamento)." };
  if (nome.length > 80) return { error: "Use até 80 caracteres no nome." };

  const vaga = await getVagaDaEmpresa(vagaId, session.usuarioId);
  if (!vaga) return { error: "Vaga não encontrada." };

  const total = await queryOne<{ n: string }>(`SELECT count(*)::text AS n FROM vaga_modelos WHERE empresa_id = $1`, [session.usuarioId]);
  if (Number(total?.n ?? 0) >= LIMITE_MODELOS) return { error: `Você já tem ${LIMITE_MODELOS} modelos. Exclua algum para salvar outro.` };

  await query(`INSERT INTO vaga_modelos (empresa_id, nome, dados) VALUES ($1,$2,$3)`, [session.usuarioId, nome, JSON.stringify(inicialDaVaga(vaga))]);
  revalidatePath("/painel/vagas/nova");
  return { ok: true };
}

export async function excluirModeloVaga(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const id = String(formData.get("id") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) await query(`DELETE FROM vaga_modelos WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId]);
  revalidatePath("/painel/vagas/nova");
  redirect("/painel/vagas/nova");
}
