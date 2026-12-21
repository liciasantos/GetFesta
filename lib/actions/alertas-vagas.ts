"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { lerValor } from "@/lib/contratos";
import { getCidadesParaAlerta } from "@/lib/data/alertas-vagas";

export type AlertasActionState = { ok?: boolean; error?: string } | undefined;

/** Profissional escolhe cidades, valor mínimo e canal dos alertas de vaga nova. */
export async function salvarAlertasVagas(_prev: AlertasActionState, formData: FormData): Promise<AlertasActionState> {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") return { error: "Sessão inválida." };

  const { cidades: permitidas } = await getCidadesParaAlerta(session.usuarioId);
  const ids = new Set(permitidas.map((c) => c.id));
  const escolhidas = [...new Set(formData.getAll("cidades").map((v) => Number(v)).filter((n) => Number.isInteger(n) && ids.has(n)))];
  // marcar todas = o mesmo que não restringir
  const cidades = escolhidas.length === ids.size ? [] : escolhidas;

  const brutoValor = String(formData.get("valorMinimo") ?? "").trim();
  const valorMinimo = brutoValor === "" ? null : lerValor(brutoValor);
  if (brutoValor !== "" && (valorMinimo === null || valorMinimo > 100000)) return { error: "Informe um valor mínimo válido (ex.: 150)." };

  const viaWhatsapp = formData.get("viaWhatsapp") === "on";
  const viaPush = formData.get("viaPush") === "on";
  if (!viaWhatsapp && !viaPush) return { error: "Ligue pelo menos um canal de aviso: WhatsApp ou notificação no celular." };

  await query(
    `INSERT INTO profissional_alertas (profissional_id, cidades, valor_minimo, via_whatsapp, via_push, atualizado_em)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (profissional_id) DO UPDATE
       SET cidades = $2, valor_minimo = $3, via_whatsapp = $4, via_push = $5, atualizado_em = now()`,
    [session.usuarioId, cidades, valorMinimo, viaWhatsapp, viaPush]
  );
  revalidatePath("/perfil-profissional");
  return { ok: true };
}
