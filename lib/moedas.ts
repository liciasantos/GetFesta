/** Regras das moedas GetFesta. Sem banco, pra poder ser lida e testada em qualquer lugar.
 * A página /moedas/duvidas mostra estes mesmos números. */

export const MOEDAS = {
  indicacaoCadastro: 10, // indicado confirmou o e-mail
  indicacaoAtivacao: 20, // indicado fez algo real (perfil, pedido)
  compartilharVaga: 1,
  postInstagram: 15,
  lerArtigo: 1,
  compartilharArtigo: 1,
  /** profissional escolhido por uma empresa em uma vaga (1 por vaga) */
  selecionadoVaga: 1,
  /** feedback (avaliação) de uma vaga: quem envia e quem recebe ganham 1 moeda, uma vez por vaga */
  feedbackDado: 1,
  feedbackRecebido: 1,
} as const;

export const LIMITES = {
  /** indicados que rendem moeda por mês, por pessoa */
  indicadosPorMes: 15,
  /** vagas compartilhadas que rendem moeda por dia / por mês */
  vagasPorDia: 3,
  vagasPorMes: 20,
  /** moedas de blog (ler + compartilhar artigos, juntas) por dia / por mês: sozinhas nunca chegam ao mínimo do mês */
  artigosPorDia: 4,
  artigosPorMes: 20,
  /** vagas em que o profissional foi selecionado e que rendem moeda por mês */
  selecoesPorMes: 10,
  /** dias depois do evento para pagar a moeda da seleção mesmo que a empresa não envie o feedback */
  diasSelecaoSemFeedback: 30,
  /** moedas de feedback (enviados + recebidos, juntos) por mês */
  feedbacksPorMes: 20,
  /** tempo de leitura e quanto do artigo precisa ser percorrido */
  leituraSegundos: 60,
  leituraRolagemMinima: 0.7,
  /** posts enviados (pendentes + aprovados) por semana */
  postsPorSemana: 2,
  /** dias de carência das moedas de indicação antes de entrarem no ranking */
  carenciaIndicacaoDias: 3,
  /** mínimo de moedas no período pra concorrer ao prêmio */
  minimoMes: 30,
  minimoTrimestre: 90,
  /** no trimestre, em quantos dos 3 meses a pessoa precisa ter feito o mínimo mensal */
  mesesAtivosTrimestre: 2,
} as const;

/** Contas criadas antes desta data participam sem precisar confirmar o e-mail
 * (antes de 09/12/2026) participam sem confirmar o e-mail. Quem se cadastra de 09/12 em diante precisa confirmar. */
export const CORTE_EMAIL_CONFIRMADO = "2026-12-09T00:00:00-03:00";

export const TIPOS_LANCAMENTO: Record<string, string> = {
  indicacao_cadastro: "Indicado confirmou o cadastro",
  indicacao_ativacao: "Indicado ativou a conta",
  compartilhar_vaga: "Vaga compartilhada",
  post_instagram: "Post no Instagram",
  ler_artigo: "Artigo do blog lido",
  compartilhar_artigo: "Artigo do blog compartilhado",
  vaga_selecionada: "Selecionado em uma vaga",
  feedback_dado: "Feedback enviado",
  feedback_recebido: "Feedback recebido",
  ajuste: "Ajuste da equipe GetFesta",
  estorno: "Estorno",
};

/** Prêmio de cada mês (ranking de moedas): acrescente uma linha por mês. O de janeiro/2027 já está pronto. */
export type PremioMes = {
  /** AAAA-MM do mês em que este prêmio vale */
  mes: string;
  /** frase curta, usada no destaque da área logada */
  titulo: string;
  /** um item por colocação premiada, do 1º em diante */
  colocacoes: string[];
};

export const PREMIOS_POR_MES: PremioMes[] = [
  {
    mes: "2026-12",
    titulo: "1 ingresso para Vingadores: Doomsday",
    colocacoes: ["1º lugar: 1 ingresso para Vingadores: Doomsday (Cinesystem)"],
  },
  {
    mes: "2027-01",
    titulo: "Pódio ganha plano Light: 3, 2 e 1 mês",
    colocacoes: ["1º lugar: 3 meses do plano Light", "2º lugar: 2 meses do plano Light", "3º lugar: 1 mês do plano Light"],
  },
];

/** Prêmio que vale no mês (ou null se ainda não foi cadastrado). */
export function premioDoMes(chave: string = chaveMes()): PremioMes | null {
  return PREMIOS_POR_MES.find((p) => p.mes === chave) ?? null;
}

export const PREMIOS_TRIMESTRE = {
  light: "2 meses do plano Light",
  brindes: "kit GetFesta (copo, caderno, caneta, ecobag e camiseta)",
  quantosLight: 5,
  quantosBrinde: 3,
};

export const ARROBA_INSTAGRAM = "@getfesta";
export const HASHTAG_PARCERIA = "#parceria";

export type Periodo = {
  inicio: string; // AAAA-MM-DD (inclusivo)
  fim: string; // AAAA-MM-DD (exclusivo)
  rotulo: string;
  /** dias (inteiros) até o fim do período, contando hoje */
  diasRestantes: number;
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Data de hoje no fuso de Brasília (sem horário de verão desde 2019). */
function hojeBrasilia(agora: Date) {
  const b = new Date(agora.getTime() - 3 * 3600 * 1000);
  return { ano: b.getUTCFullYear(), mes: b.getUTCMonth(), dia: b.getUTCDate() };
}

const iso = (ano: number, mes: number) => {
  const a = ano + Math.floor(mes / 12);
  const m = ((mes % 12) + 12) % 12;
  return `${a}-${String(m + 1).padStart(2, "0")}-01`;
};

function diasAte(agora: Date, fimIso: string) {
  const h = hojeBrasilia(agora);
  const hoje = Date.UTC(h.ano, h.mes, h.dia);
  const [a, m, d] = fimIso.split("-").map(Number);
  return Math.max(0, Math.round((Date.UTC(a, m - 1, d) - hoje) / 86400000));
}

/** Período de um mês qualquer (chave AAAA-MM), por exemplo para fechar o ranking de um mês que já acabou. */
export function periodoDaChave(chave: string): Periodo {
  const [a, m] = chave.split("-").map(Number);
  return { inicio: iso(a, m - 1), fim: iso(a, m), rotulo: `${MESES[m - 1]} de ${a}`, diasRestantes: 0 };
}

/** Chave AAAA-MM do mês anterior (fuso de Brasília). */
export function chaveMesAnterior(agora = new Date()): string {
  const { ano, mes } = hojeBrasilia(agora);
  return iso(ano, mes - 1).slice(0, 7);
}

/** O resultado de um mês só fica certo depois da carência das moedas de indicação (a última pode liberar
 * até 3 dias depois do fim do mês): anunciamos o vencedor a partir do dia 4 do mês seguinte (fim do mês + 3 dias). */
export function resultadoDoMesFechado(chave: string, agora = new Date()): boolean {
  const fim = periodoDaChave(chave).fim;
  const h = hojeBrasilia(agora);
  const [a, m, d] = fim.split("-").map(Number);
  const diasDesdeOFim = Math.round((Date.UTC(h.ano, h.mes, h.dia) - Date.UTC(a, m - 1, d)) / 86400000);
  return diasDesdeOFim >= LIMITES.carenciaIndicacaoDias;
}

export function periodoMes(agora = new Date()): Periodo {
  const { ano, mes } = hojeBrasilia(agora);
  const fim = iso(ano, mes + 1);
  return { inicio: iso(ano, mes), fim, rotulo: `${MESES[mes]} de ${ano}`, diasRestantes: diasAte(agora, fim) };
}

export function periodoTrimestre(agora = new Date()): Periodo {
  const { ano, mes } = hojeBrasilia(agora);
  const ini = Math.floor(mes / 3) * 3;
  const fim = iso(ano, ini + 3);
  const n = ini / 3 + 1;
  return { inicio: iso(ano, ini), fim, rotulo: `${n}º trimestre de ${ano}`, diasRestantes: diasAte(agora, fim) };
}

export function chaveMes(agora = new Date()) {
  return periodoMes(agora).inicio.slice(0, 7);
}

/** Link com o código de quem indica. */
export function linkIndicacao(origem: string, codigo: string) {
  return `${origem.replace(/\/$/, "")}/r/${codigo}`;
}

const POST_INSTAGRAM = /^https?:\/\/(www\.)?instagram\.com\/(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})\/?(\?.*)?$/i;

/** Normaliza o link de um post do Instagram (sem query, sem www) ou devolve null. */
export function normalizarLinkInstagram(bruto: string): string | null {
  const m = bruto.trim().match(POST_INSTAGRAM);
  if (!m) return null;
  const tipo = m[2].toLowerCase() === "reels" ? "reel" : m[2].toLowerCase();
  return `https://www.instagram.com/${tipo}/${m[3]}/`;
}

/** Quem pode concorrer ao prêmio do mês. */
export function elegivelMes(total: number) {
  return total >= LIMITES.minimoMes;
}

/** Quem pode concorrer ao prêmio do trimestre: soma mínima + constância. */
export function elegivelTrimestre(total: number, mesesComMinimo: number) {
  return total >= LIMITES.minimoTrimestre && mesesComMinimo >= LIMITES.mesesAtivosTrimestre;
}

/** Primeiro nome, pra mostrar profissionais sem expor o nome completo. */
export function primeiroNome(nome: string) {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

// ---------------------------------------------------------------------
// Guilda GetFesta: o tema de RPG das moedas. O nível vem do total de moedas
// já confirmadas na vida toda (não zera na virada do mês, o ranking sim).
// ---------------------------------------------------------------------

export const NOME_GUILDA = "Guilda GetFesta";

export type Nivel = {
  numero: number;
  nome: string;
  /** moedas necessárias pra chegar neste nível */
  minimo: number;
  /** cor do emblema */
  cor: string;
};

export const NIVEIS: Nivel[] = [
  { numero: 1, nome: "Recruta da Festa", minimo: 0, cor: "#9aa5b1" },
  { numero: 2, nome: "Aprendiz de Balões", minimo: 30, cor: "#e0a878" },
  { numero: 3, nome: "Bardo Animador", minimo: 100, cor: "#4fa3d9" },
  { numero: 4, nome: "Mestre de Cerimônias", minimo: 250, cor: "#8b5cf6" },
  { numero: 5, nome: "Arquimago do Evento", minimo: 500, cor: "#e04f5f" },
  { numero: 6, nome: "Lenda da Guilda", minimo: 1000, cor: "#f5b82e" },
];

export type ProgressoNivel = {
  atual: Nivel;
  proximo: Nivel | null;
  /** 0-100: quanto já andou até o próximo nível */
  pct: number;
  faltam: number;
};

export function nivelPorMoedas(total: number): ProgressoNivel {
  const t = Math.max(0, Math.floor(total));
  let atual = NIVEIS[0];
  for (const n of NIVEIS) if (t >= n.minimo) atual = n;
  const proximo = NIVEIS.find((n) => n.minimo > atual.minimo) ?? null;
  if (!proximo) return { atual, proximo: null, pct: 100, faltam: 0 };
  const pct = Math.round(((t - atual.minimo) / (proximo.minimo - atual.minimo)) * 100);
  return { atual, proximo, pct, faltam: proximo.minimo - t };
}

/** Título de quem está no topo do ranking da temporada. */
export function tituloDaPosicao(posicao: number): string | null {
  if (posicao === 1) return "Campeão da temporada";
  if (posicao === 2) return "Vice-campeão";
  if (posicao === 3) return "Terceiro da guilda";
  if (posicao <= 5) return "Elite da guilda";
  return null;
}

export const MISSOES = {
  indicar: { nome: "Recrutar aliados", dica: "Convide pessoas para a guilda pelo seu link." },
  postar: { nome: "Proclamar nos reinos sociais", dica: "Poste no Instagram marcando o GetFesta." },
  vagas: { nome: "Chamar aventureiros", dica: "Divulgue vagas para outros profissionais." },
  blog: { nome: "Estudar os pergaminhos", dica: "Leia e compartilhe os artigos do blog." },
};
