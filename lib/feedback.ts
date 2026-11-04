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
} as const;
export type ContextoFeedback = keyof typeof CONTEXTOS_FEEDBACK;

/** Máximo de feedbacks por usuário em 24h (evita abuso / e-mail em massa). */
export const LIMITE_FEEDBACK_DIA = 5;
