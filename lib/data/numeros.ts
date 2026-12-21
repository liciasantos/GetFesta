import { unstable_cache } from "next/cache";
import { queryOne } from "@/lib/db";
import { ESTADOS } from "@/lib/estados";

export type NumerosSite = { empresas: number; profissionais: number; estados: number };

/** Números reais da plataforma pra faixa da home (nada inventado): empresas e
 * profissionais com conta ativa e estados onde a GetFesta já funciona (a lista
 * de estados do cadastro e da busca, ver lib/estados.ts). */
async function lerNumerosSite(): Promise<NumerosSite> {
  const r = await queryOne<{ empresas: string; profissionais: string }>(
    `SELECT
       (SELECT count(*) FROM usuarios WHERE tipo = 'empresa') AS empresas,
       (SELECT count(*) FROM usuarios WHERE tipo = 'profissional') AS profissionais`
  );
  return {
    empresas: Number(r?.empresas ?? 0),
    profissionais: Number(r?.profissionais ?? 0),
    estados: ESTADOS.length,
  };
}

/** A faixa da home não precisa ser em tempo real: 5 min de cache. */
export const getNumerosSite = unstable_cache(lerNumerosSite, ["numeros-site"], { revalidate: 300, tags: ["numeros"] });
