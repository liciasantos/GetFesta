/** Onde um anúncio pago pode aparecer (coluna anuncios.locais). Fora do
 * arquivo "use server" porque ele só pode exportar funções. */
export const LOCAIS_ANUNCIO = {
  home: "Página inicial",
  painel_cliente: "Área do cliente",
  painel_empresa: "Painel da empresa",
  painel_profissional: "Painel do profissional",
  blog: "Blog (abaixo dos artigos)",
} as const;
export type LocalAnuncio = keyof typeof LOCAIS_ANUNCIO;

export function ehLocalAnuncio(v: string): v is LocalAnuncio {
  return v in LOCAIS_ANUNCIO;
}
