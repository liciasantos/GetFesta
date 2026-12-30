"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { avisarConviteVaga } from "@/lib/whatsapp/avisos";

export type FreelaState = { ok?: boolean; error?: string; favorito?: boolean } | undefined;

const LIMITE_FREELAS = 100;

/** Salva (ou tira) um profissional dos "Meus freelas" da empresa. */
export async function alternarFreela(profissionalId: string): Promise<FreelaState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };
  if (!/^[0-9a-f-]{36}$/i.test(profissionalId)) return { error: "Profissional inválido." };
  const ja = await queryOne<{ x: number }>(`SELECT 1 AS x FROM empresa_freelas WHERE empresa_id = $1 AND profissional_id = $2`, [session.usuarioId, profissionalId]);
  if (ja) {
    await query(`DELETE FROM empresa_freelas WHERE empresa_id = $1 AND profissional_id = $2`, [session.usuarioId, profissionalId]);
    revalidatePath("/painel/freelas");
    return { ok: true, favorito: false };
  }
  const total = await queryOne<{ n: string }>(`SELECT count(*)::text AS n FROM empresa_freelas WHERE empresa_id = $1`, [session.usuarioId]);
  if (Number(total?.n ?? 0) >= LIMITE_FREELAS) return { error: `Você já tem ${LIMITE_FREELAS} freelas salvos.` };
  const existe = await queryOne<{ x: number }>(`SELECT 1 AS x FROM profissionais p JOIN usuarios u ON u.id = p.usuario_id AND u.ativo AND NOT u.banido WHERE p.usuario_id = $1`, [profissionalId]);
  if (!existe) return { error: "Profissional não encontrado." };
  await query(`INSERT INTO empresa_freelas (empresa_id, profissional_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [session.usuarioId, profissionalId]);
  revalidatePath("/painel/freelas");
  return { ok: true, favorito: true };
}

/** Convida um freela salvo para uma vaga aberta: ele recebe o aviso (WhatsApp e push) e se candidata como qualquer um. */
export async function convidarFreela(vagaId: string, profissionalId: string): Promise<FreelaState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };
  const vaga = await queryOne<{ categoria_profissional_id: number; status: string; passou: boolean }>(
    `SELECT categoria_profissional_id, status::text AS status, (data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS passou
       FROM vagas_profissionais WHERE id = $1 AND empresa_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!vaga) return { error: "Vaga não encontrada." };
  if (vaga.status !== "aberta" || vaga.passou) return { error: "Só dá para convidar para vagas abertas, com data futura." };
  const fav = await queryOne<{ x: number }>(`SELECT 1 AS x FROM empresa_freelas WHERE empresa_id = $1 AND profissional_id = $2`, [session.usuarioId, profissionalId]);
  if (!fav) return { error: "Esse profissional não está nos seus freelas." };
  const atua = await queryOne<{ x: number }>(`SELECT 1 AS x FROM profissional_categorias WHERE profissional_id = $1 AND categoria_id = $2`, [profissionalId, vaga.categoria_profissional_id]);
  if (!atua) return { error: "Esse profissional não atua nessa função." };
  const ja = await queryOne<{ x: number }>(`SELECT 1 AS x FROM vaga_convites WHERE vaga_id = $1 AND profissional_id = $2`, [vagaId, profissionalId]);
  if (ja) return { ok: true };
  await query(`INSERT INTO vaga_convites (vaga_id, profissional_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [vagaId, profissionalId]);
  after(() => avisarConviteVaga(vagaId, profissionalId));
  revalidatePath(`/painel/vagas/${vagaId}`);
  return { ok: true };
}
