import { query, queryOne } from "@/lib/db";
import type { VagaInicial } from "@/lib/vaga-inicial";

export type ModeloVaga = { id: string; nome: string; dados: VagaInicial };

export async function listModelosVaga(empresaId: string): Promise<ModeloVaga[]> {
  return query<ModeloVaga>(`SELECT id, nome, dados FROM vaga_modelos WHERE empresa_id = $1 ORDER BY criado_em DESC LIMIT 30`, [empresaId]);
}

export async function getModeloVaga(id: string, empresaId: string): Promise<ModeloVaga | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return queryOne<ModeloVaga>(`SELECT id, nome, dados FROM vaga_modelos WHERE id = $1 AND empresa_id = $2`, [id, empresaId]);
}
