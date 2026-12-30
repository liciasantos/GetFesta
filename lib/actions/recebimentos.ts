"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

/** Marca (ou desfaz) o recebimento do sinal ou do restante de um contrato. */
export async function marcarRecebimento(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const id = String(formData.get("contratoId") ?? "");
  const tipo = formData.get("tipo") === "sinal" ? "sinal_recebido_em" : "restante_recebido_em";
  const recebido = formData.get("recebido") === "1";
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    await query(`UPDATE contratos SET ${tipo} = ${recebido ? "now()" : "NULL"} WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId]);
  }
  revalidatePath("/painel/recebimentos");
}
