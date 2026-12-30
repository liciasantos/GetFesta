import { query } from "@/lib/db";

export type ItemCatalogo = { id: string; nome: string; preco: number | null };

export async function listCatalogo(empresaId: string): Promise<ItemCatalogo[]> {
  const rows = await query<{ id: string; nome: string; preco: string | null }>(
    `SELECT id, nome, preco::text AS preco FROM empresa_catalogo WHERE empresa_id = $1 ORDER BY nome LIMIT 200`,
    [empresaId]
  );
  return rows.map((r) => ({ id: r.id, nome: r.nome, preco: r.preco === null ? null : Number(r.preco) }));
}
