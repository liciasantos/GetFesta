import crypto from "crypto";
import type { DadosProposta, ItemProposta, Secao } from "@/lib/propostas";

/** Impressão digital do conteúdo da proposta no momento do aceite: se qualquer
 * palavra ou valor mudar depois, o hash muda. */
export function hashDaProposta(p: { titulo: string; dados: DadosProposta; itens: ItemProposta[]; secoes: Secao[]; cnpj: string }): string {
  const canon = JSON.stringify({
    t: p.titulo,
    c: p.cnpj,
    d: Object.entries(p.dados).sort(([a], [b]) => a.localeCompare(b)),
    i: p.itens.map((x) => [x.descricao, x.quantidade, x.valorUnit]),
    s: p.secoes.map((x) => [x.titulo, x.texto]),
  });
  return crypto.createHash("sha256").update(canon).digest("hex");
}

export type AceiteProposta = { nome: string; ip: string | null; userAgent: string | null; hash: string };

export const TEXTO_ACEITE_PROPOSTA = "Li a proposta e aceito os valores e as condições descritas.";
