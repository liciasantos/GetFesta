/** Reputação das empresas: regra da pontuação (0 a 100) do ranking.
 * Sem acesso a banco, pra poder ser lida e testada em qualquer lugar.
 *
 * Três partes, com pesos fixos e públicos (a página /ranking mostra isto):
 *  - Avaliação (50): nota média que os clientes deram, com peso pela
 *    quantidade de avaliações (poucas avaliações puxam a nota pra média).
 *  - Pontualidade (25): % de vezes em que a empresa foi pontual, vindo das
 *    avaliações de profissionais ("respeitou o horário") e das permutas.
 *  - Presença (25): resposta aos pedidos (15) e atividade nos últimos 90
 *    dias, como interesses enviados e avaliações recebidas (10).
 */

export const PESO_AVALIACAO = 50;
export const PESO_PONTUALIDADE = 25;
export const PESO_RESPOSTA = 15;
export const PESO_ATIVIDADE = 10;

/** Nota "de partida" e quantas avaliações ela vale: empresa com 1 avaliação 5.0
 * não passa na frente de quem tem 40 avaliações 4.8. */
const NOTA_BASE = 4.0;
const PESO_NOTA_BASE = 5;
/** Pontualidade de partida (80%) e quantos registros ela vale. */
const PONTUAL_BASE = 0.8;
const PESO_PONTUAL_BASE = 5;
/** Atividade que enche a barra de "presença": 10 ações em 90 dias. */
const ATIVIDADE_MAXIMA = 10;

export type SinaisEmpresa = {
  nota: number; // média 0-5 (0 se sem avaliação)
  avaliacoes: number;
  pontuais: number; // registros em que foi pontual
  registrosPontualidade: number; // total de registros de pontualidade
  taxaResposta: number; // 0-100
  atividade90d: number;
};

export type Pontuacao = {
  total: number; // 0-100, uma casa decimal
  avaliacao: number; // 0-PESO_AVALIACAO
  pontualidade: number; // 0-PESO_PONTUALIDADE
  presenca: number; // 0-(PESO_RESPOSTA+PESO_ATIVIDADE)
};

const arredonda = (n: number) => Math.round(n * 10) / 10;

export function calcularPontuacao(s: SinaisEmpresa): Pontuacao {
  const notaSuave = (s.avaliacoes * s.nota + PESO_NOTA_BASE * NOTA_BASE) / (s.avaliacoes + PESO_NOTA_BASE);
  const avaliacao = (notaSuave / 5) * PESO_AVALIACAO;

  const taxaPontual = (s.pontuais + PESO_PONTUAL_BASE * PONTUAL_BASE) / (s.registrosPontualidade + PESO_PONTUAL_BASE);
  const pontualidade = taxaPontual * PESO_PONTUALIDADE;

  const resposta = (Math.min(100, Math.max(0, s.taxaResposta)) / 100) * PESO_RESPOSTA;
  const atividade = (Math.min(ATIVIDADE_MAXIMA, s.atividade90d) / ATIVIDADE_MAXIMA) * PESO_ATIVIDADE;

  return {
    total: arredonda(avaliacao + pontualidade + resposta + atividade),
    avaliacao: arredonda(avaliacao),
    pontualidade: arredonda(pontualidade),
    presenca: arredonda(resposta + atividade),
  };
}
