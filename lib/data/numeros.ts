import { queryOne } from "@/lib/db";

export type NumerosSite = { fornecedores: number; cidades: number; pedidos: number };

/** Números reais da plataforma pra faixa da home (nada inventado): empresas
 * cadastradas, cidades onde alguma empresa atua e pedidos publicados. */
export async function getNumerosSite(): Promise<NumerosSite> {
  const r = await queryOne<{ fornecedores: string; cidades: string; pedidos: string }>(
    `SELECT
       (SELECT count(*) FROM empresas) AS fornecedores,
       (SELECT count(DISTINCT cidade_id) FROM empresa_areas_atuacao) AS cidades,
       (SELECT count(*) FROM pedidos) AS pedidos`
  );
  return {
    fornecedores: Number(r?.fornecedores ?? 0),
    cidades: Number(r?.cidades ?? 0),
    pedidos: Number(r?.pedidos ?? 0),
  };
}
