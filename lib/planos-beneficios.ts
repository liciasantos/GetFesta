import { LIMITE_CONTRATOS_GRATIS_MES } from "@/lib/contratos";
import { LIMITE_PROPOSTAS_GRATIS_MES } from "@/lib/propostas";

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
    beneficios: [
      "Até 30 orçamentos respondidos por mês",
      "Perfil completo com fotos e descrição",
      "Suporte por WhatsApp",
      "Importe o seu contrato em Word ou PDF",
      "Repita vagas em várias datas e salve modelos de vaga",
    ],
  },
  {
    nome: "Completo",
    destaque: true,
    beneficios: [
      "Tudo do Light, e mais:",
      "Orçamentos ilimitados por mês",
      "3 meses em Destaques da semana na home",
      "Pra manter o destaque no ciclo seguinte, é só contratar o plano trimestral",
    ],
  },
] as const;

/** Selo do plano em destaque. Não use "Mais popular" enquanto ninguém tiver assinado. */
export const SELO_PLANO_DESTAQUE = "Recomendado";

/** Preços de lista (antes da promoção de 2027), só para mostrar riscado ao lado do valor promocional.
 * O valor cobrado vem do banco (planos.valor_mensal). */
export const PRECO_CHEIO: Record<string, number> = { Light: 25, Completo: 60 };
export const ROTULO_PROMOCAO = "Promoção 2027";

/** Preço de lista, se o valor atual do plano estiver abaixo dele (ou seja, se há promoção). */
export function precoCheioDoPlano(nome: string, valorAtual: number): number | null {
  const cheio = PRECO_CHEIO[nome];
  return cheio && valorAtual > 0 && valorAtual < cheio ? cheio : null;
}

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

/** Propostas com a logo da empresa: Grátis tem limite por mês, planos pagos não. */
export function beneficioPropostasDoPlano(nomePlano: string): string {
  if (nomePlano === "Grátis") {
    return `Propostas com a sua logo, em PDF ou com aceite online: até ${LIMITE_PROPOSTAS_GRATIS_MES} por mês`;
  }
  return "Propostas com a sua logo, em PDF ou com aceite online: sem limite";
}

/** Linhas de recursos que dependem do plano (propostas e contratos). */
export function beneficiosDeRecursos(nomePlano: string): string[] {
  return [beneficioPropostasDoPlano(nomePlano), beneficioContratosDoPlano(nomePlano)];
}

/** Recursos novos ganham a etiqueta "Novo" na lista de benefícios. */
export function ehNovidade(beneficio: string): boolean {
  return ["Permuta", "Contratos", "Propostas", "Importe", "Repita"].some((p) => beneficio.startsWith(p));
}
