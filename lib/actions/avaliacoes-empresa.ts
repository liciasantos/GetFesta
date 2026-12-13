"use server";

import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getVagaParaAvaliar } from "@/lib/data/avaliacoes-empresa";
import { concluirCicloVaga } from "@/lib/data/moedas";

export type AvaliarEmpresaState = { ok?: boolean; error?: string } | undefined;

function simNao(v: FormDataEntryValue | null): boolean | null {
  return v === "sim" ? true : v === "nao" ? false : null;
}

/** Profissional avalia a empresa de uma vaga em que foi selecionado (depois
 * do evento, dentro do prazo). Uma avaliação por vaga. */
export async function avaliarEmpresa(_prev: AvaliarEmpresaState, fd: FormData): Promise<AvaliarEmpresaState> {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") return { error: "Entre como profissional para avaliar." };

  const vagaId = String(fd.get("vagaId") ?? "");
  const nota = Number(fd.get("nota"));
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return { error: "Dê uma nota de 1 a 5." };

  const vaga = await getVagaParaAvaliar(vagaId, session.usuarioId);
  if (!vaga) return { error: "Vaga não encontrada." };
  if (vaga.ja_avaliou) return { ok: true };
  if (!vaga.elegivel) return { error: "O prazo para avaliar esta vaga já passou." };

  const comentario = String(fd.get("comentario") ?? "").trim().slice(0, 1000) || null;

  await query(
    `INSERT INTO avaliacoes_empresa_profissional
       (vaga_id, empresa_id, profissional_id, categoria_nome, nota, pagou, briefing, respeito, horario, trabalharia_de_novo, comentario)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (vaga_id, profissional_id) DO NOTHING`,
    [
      vaga.vaga_id,
      vaga.empresa_id,
      session.usuarioId,
      vaga.categoria_nome,
      nota,
      simNao(fd.get("pagou")),
      simNao(fd.get("briefing")),
      simNao(fd.get("respeito")),
      simNao(fd.get("horario")),
      simNao(fd.get("denovo")),
      comentario,
    ]
  );
  await concluirCicloVaga(vaga.vaga_id, session.usuarioId);
  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Admin esconde (ou volta a mostrar) o comentário de uma avaliação. A nota continua contando. */
export async function alternarComentarioOculto(id: string): Promise<{ ok?: boolean; error?: string }> {
  const session = await getSession();
  if (!session || session.tipo !== "admin") return { error: "Sem permissão." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "Avaliação inválida." };
  const r = await queryOne<{ id: string }>(
    `UPDATE avaliacoes_empresa_profissional SET oculto = NOT oculto WHERE id = $1 RETURNING id`,
    [id]
  );
  if (!r) return { error: "Avaliação não encontrada." };
  revalidatePath("/admin/avaliacoes-empresas");
  return { ok: true };
}
