import { unstable_cache } from "next/cache";
import { query } from "@/lib/db";

/** Listas que quase nunca mudam (só por migração): ficam em cache por 10 min e
 * poupam uma ida ao banco em quase toda página. */
const CACHE_GEO = { revalidate: 600, tags: ["geo"] };

export type Cidade = { id: number; estado: string; nome: string; macrorregiao: string | null };
export type Bairro = { id: number; cidade_id: number; nome: string };

export const listCidades = unstable_cache(
  async (): Promise<Cidade[]> => query<Cidade>(`SELECT id, estado, nome, macrorregiao FROM cidades ORDER BY nome`),
  ["geo-cidades"],
  CACHE_GEO
);

export async function listBairros(cidadeId: number): Promise<Bairro[]> {
  return query<Bairro>(`SELECT id, cidade_id, nome FROM bairros WHERE cidade_id = $1 ORDER BY nome`, [cidadeId]);
}

export type Categoria = { id: number; slug: string; nome: string };

export const listCategorias = unstable_cache(
  async (): Promise<Categoria[]> => query<Categoria>(`SELECT id, slug, nome FROM categorias ORDER BY nome`),
  ["geo-categorias"],
  CACHE_GEO
);
