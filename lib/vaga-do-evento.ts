import { dataBR, type CategoriaContrato } from "@/lib/contratos";
import type { Cidade } from "@/lib/data/geo";
import type { VagaInicial } from "@/lib/vaga-inicial";

/** Dados da festa que a empresa já digitou no contrato ou na proposta. Sem acesso a banco. */
export type DadosEvento = {
  dataEvento: string; // AAAA-MM-DD
  horaInicio: string;
  horaFim: string;
  convidados: string;
  localEvento: string;
  /** o que será feito/entregue, em texto corrido (serviços do contrato ou itens da proposta) */
  servicos: string;
  categoria: CategoriaContrato;
};

export type VagaDoEvento = {
  inicial: VagaInicial;
  dataEvento: string | null;
  /** o que já veio preenchido (para explicar na tela) */
  preenchido: string[];
  /** o que a empresa ainda precisa decidir */
  falta: string[];
};

// só mapeia quando a função é óbvia; o resto a empresa escolhe
const FUNCAO_POR_CATEGORIA: Partial<Record<CategoriaContrato, string>> = {
  personagem_vivo: "ator",
  animacao: "animador",
};

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Procura no endereço do evento o nome de uma cidade conhecida (a mais longa vence: "Rio de Janeiro" > "Rio"). */
export function acharCidadeNoEndereco(endereco: string, cidades: Cidade[]): Cidade | null {
  const alvo = ` ${semAcento(endereco).replace(/[^a-z0-9]+/g, " ")} `;
  let melhor: Cidade | null = null;
  for (const c of cidades) {
    const nome = ` ${semAcento(c.nome).replace(/[^a-z0-9]+/g, " ").trim()} `;
    if (alvo.includes(nome) && (!melhor || c.nome.length > melhor.nome.length)) melhor = c;
  }
  return melhor;
}

/** Monta a vaga a partir da festa. NUNCA copia nome, CPF, telefone, e-mail nem valor do cliente: a vaga é
 * vista pelos profissionais, e o valor do contrato é o que o cliente paga, não o que a empresa paga ao freela. */
export function vagaDoEvento(
  e: DadosEvento,
  opts: { cidades: Cidade[]; funcoes: { id: number; slug: string }[]; cidadeSugerida: number | null }
): VagaDoEvento {
  const preenchido: string[] = [];
  const falta: string[] = [];

  const dataEvento = /^\d{4}-\d{2}-\d{2}$/.test(e.dataEvento) ? e.dataEvento : null;
  if (dataEvento) preenchido.push("data do evento");
  else falta.push("a data do evento");

  const horaInicio = /^\d{2}:\d{2}$/.test(e.horaInicio) ? e.horaInicio : "";
  const horaTermino = /^\d{2}:\d{2}$/.test(e.horaFim) ? e.horaFim : "";
  if (horaInicio && horaTermino) preenchido.push("horário de início e de término");
  else {
    if (horaInicio) preenchido.push("horário de início");
    falta.push(horaInicio ? "o horário de término" : "os horários de início e de término");
  }

  const endereco = e.localEvento.trim().slice(0, 300);
  if (endereco) preenchido.push("endereço do evento (só o profissional que você escolher vai ver)");

  // cidade: primeiro pelo endereço digitado; senão, sugere a cidade onde a empresa atua
  const doEndereco = endereco ? acharCidadeNoEndereco(endereco, opts.cidades) : null;
  let cidadeId: number | null = doEndereco?.id ?? null;
  if (cidadeId) preenchido.push(`cidade (${doEndereco!.nome})`);
  else if (opts.cidadeSugerida) {
    cidadeId = opts.cidadeSugerida;
    falta.push("confirmar a cidade (sugerimos uma onde sua empresa atua)");
  } else falta.push("a cidade do evento");

  const slugFuncao = FUNCAO_POR_CATEGORIA[e.categoria];
  const funcao = slugFuncao ? (opts.funcoes.find((f) => f.slug === slugFuncao)?.id ?? null) : null;
  if (funcao) {
    preenchido.push("função sugerida pelo tipo de serviço");
    falta.push("conferir se a função está certa");
  } else falta.push("a função que você precisa");

  const linhas: string[] = [];
  if (dataEvento) {
    const horario = horaInicio ? (horaTermino ? `, das ${horaInicio} às ${horaTermino}` : `, a partir das ${horaInicio}`) : "";
    linhas.push(`Evento no dia ${dataBR(dataEvento)}${horario}.`);
  }
  const convidados = e.convidados.trim();
  if (convidados) linhas.push(`Cerca de ${convidados} convidados.`);
  const servicos = e.servicos.trim().replace(/\s+/g, " ").slice(0, 300);
  if (servicos) linhas.push(`O que será feito no evento: ${servicos}.`);
  if (linhas.length) preenchido.push("descrição com os detalhes da festa");
  falta.push("o valor que você paga ao profissional (o valor do contrato é o que o cliente paga, não entra aqui)");

  return {
    dataEvento,
    preenchido,
    falta,
    inicial: {
      titulo: null,
      categoria_profissional_id: funcao,
      cidade_id: cidadeId,
      bairro_id: null,
      vagas_desejadas: 1,
      sexo_desejado: "indiferente",
      hora_inicio: horaInicio,
      hora_termino: horaTermino,
      valor: null,
      descricao: linhas.join(" "),
      endereco: endereco || null,
      endereco_instrucoes: null,
    },
  };
}
