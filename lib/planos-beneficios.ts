import { LIMITE_CONTRATOS_GRATIS_MES } from "@/lib/contratos";

/** Nome/destaque/beneficios de cada plano de empresa pra exibicao (home e tela
 * de resumo da contratacao). O preco vem do banco (planos.valor_mensal) - ver
 * lib/data/painel.ts:listPlanosEmpresa - pra nao duplicar o valor em dois
 * lugares e desatualizar quando o preco mudar. */
export const PLANOS_BENEFICIOS = [
  {
    nome: "Grátis",
    destaque: false,
    beneficios: ["Até 6 orçamentos respondidos por mês", "Perfil completo com fotos e descrição", "Sem cartão, sem fidelidade"],
  },
  {
    nome: "Light",
    destaque: false,
    beneficios: ["Até 30 orçamentos respondidos por mês", "Perfil completo com fotos e descrição", "Suporte por WhatsApp"],
  },
  {
    nome: "Completo",
    destaque: true,
    beneficios: [
      "Orçamentos ilimitados por mês",
      "3 meses em Destaques da semana na home",
      "Pra manter o destaque no ciclo seguinte, é só contratar o plano trimestral",
    ],
  },
] as const;

export function formatPrecoPlano(valor: number): string {
  if (valor === 0) return "R$ 0";
  const numero = Number.isInteger(valor) ? String(valor) : valor.toFixed(2).replace(".", ",");
  return `R$ ${numero}`;
}

/** Contratos com a logo da empresa (novidade): Grátis tem limite por mês, planos pagos não. */
export function beneficioContratosDoPlano(nomePlano: string): string {
  if (nomePlano === "Grátis") {
    return `Contratos com a sua logo, em PDF: até ${LIMITE_CONTRATOS_GRATIS_MES} por mês`;
  }
  return "Contratos com a sua logo, em PDF: sem limite";
}

/** Recursos novos ganham a etiqueta "Novo" na lista de benefícios. */
export function ehNovidade(beneficio: string): boolean {
  return beneficio.startsWith("Permuta") || beneficio.startsWith("Contratos");
}
