/** Constantes do feedback dos usuários - fora do arquivo "use server" porque
 * ele só pode exportar funções (ver lib/actions/feedback.ts). */

export const TIPOS_FEEDBACK = {
  sugestao: { label: "Sugestão", desc: "Uma ideia pra melhorar" },
  problema: { label: "Problema", desc: "Algo não funcionou" },
  elogio: { label: "Elogio", desc: "Algo que você curtiu" },
  avaliacao: { label: "Avaliação", desc: "Resposta da pergunta rápida" },
} as const;
export type TipoFeedback = keyof typeof TIPOS_FEEDBACK;

export const STATUS_FEEDBACK = {
  novo: "Novo",
  em_analise: "Em análise",
  feito: "Feito",
  descartado: "Descartado",
} as const;
export type StatusFeedback = keyof typeof STATUS_FEEDBACK;

/** Perguntas rápidas mostradas logo depois de uma ação importante. */
export const CONTEXTOS_FEEDBACK = {
  pedido_publicado: "Como foi publicar seu pedido?",
  vaga_publicada: "Como foi publicar sua vaga?",
  candidatura: "Como foi se candidatar à vaga?",
  pesquisa_geral: "Pesquisa geral: de 0 a 10, quanto indicaria a GetFesta?",
} as const;
export type ContextoFeedback = keyof typeof CONTEXTOS_FEEDBACK;

/** Máximo de feedbacks por usuário em 24h (evita abuso / e-mail em massa). */
export const LIMITE_FEEDBACK_DIA = 5;

/** Pesquisa geral (pop-up obrigatório para quem está logado). Fica no ar só
 * entre essas datas (horário de Brasília) e some sozinha depois. */
export const PESQUISA_GERAL = {
  contexto: "pesquisa_geral" as const,
  inicio: "2026-11-04T00:00:00-03:00",
  fim: "2026-12-04T23:59:59-03:00",
};

export function pesquisaGeralNoAr(agora = new Date()): boolean {
  return agora >= new Date(PESQUISA_GERAL.inicio) && agora <= new Date(PESQUISA_GERAL.fim);
}

/** Pergunta do comentário, conforme a nota de 0 a 10. */
export function perguntaPorNotaNps(nota: number): string {
  if (nota <= 6) return "O que mais te incomoda no site hoje?";
  if (nota <= 8) return "O que falta para a GetFesta ser nota 10 para você?";
  return "O que você mais gosta na GetFesta?";
}
