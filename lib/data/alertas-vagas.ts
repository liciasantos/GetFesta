import { query, queryOne } from "@/lib/db";

export type AlertasVagas = { cidades: number[]; valorMinimo: number | null; viaWhatsapp: boolean; viaPush: boolean };
export type CidadeAlerta = { id: number; nome: string };

export const ALERTAS_PADRAO: AlertasVagas = { cidades: [], valorMinimo: null, viaWhatsapp: true, viaPush: true };

/** Preferências salvas (ou o padrão de antes: tudo do estado, os dois canais). */
export async function getAlertasVagas(profissionalId: string): Promise<AlertasVagas> {
  const r = await queryOne<{ cidades: number[]; valor_minimo: string | null; via_whatsapp: boolean; via_push: boolean }>(
    `SELECT cidades, valor_minimo, via_whatsapp, via_push FROM profissional_alertas WHERE profissional_id = $1`,
    [profissionalId]
  );
  if (!r) return ALERTAS_PADRAO;
  return { cidades: r.cidades, valorMinimo: r.valor_minimo === null ? null : Number(r.valor_minimo), viaWhatsapp: r.via_whatsapp, viaPush: r.via_push };
}

/** Estado onde o profissional atua (pelo bairro do perfil) e as cidades desse estado. */
export async function getCidadesParaAlerta(profissionalId: string): Promise<{ estado: string | null; cidades: CidadeAlerta[] }> {
  const e = await queryOne<{ estado: string }>(
    `SELECT ci.estado FROM profissionais p JOIN bairros b ON b.id = p.bairro_id JOIN cidades ci ON ci.id = b.cidade_id WHERE p.usuario_id = $1`,
    [profissionalId]
  );
  if (!e) return { estado: null, cidades: [] };
  const cidades = await query<CidadeAlerta>(`SELECT id, nome FROM cidades WHERE estado = $1 ORDER BY nome`, [e.estado]);
  return { estado: e.estado, cidades };
}
