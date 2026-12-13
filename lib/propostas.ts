/** Propostas comerciais da empresa: modelos por categoria, campos automáticos e cálculo de totais.
 * Sem acesso a banco - é usado tanto no servidor quanto no editor (cliente). */
import { dataBR, lerValor, moeda, novoIdClausula, type CategoriaContrato } from "@/lib/contratos";

export type Secao = { id: string; titulo: string; texto: string };

export type ItemProposta = {
  id: string;
  descricao: string;
  quantidade: string; // número como texto; vazio = 1
  valorUnit: string; // número como texto, ex: "3500" ou "3500,50"
};

export type DadosProposta = {
  clienteNome: string;
  clienteWhatsapp: string;
  clienteEmail: string;
  dataEvento: string; // AAAA-MM-DD
  horaInicio: string; // HH:MM
  horaFim: string;
  convidados: string;
  localEvento: string;
  desconto: string; // R$, opcional
  sinal: string; // R$ pedido pra reservar a data
  sinalPrazo: string; // AAAA-MM-DD
  restantePrazo: string; // AAAA-MM-DD
  validade: string; // AAAA-MM-DD: até quando a proposta vale
};

export const DADOS_PROPOSTA_VAZIOS: DadosProposta = {
  clienteNome: "",
  clienteWhatsapp: "",
  clienteEmail: "",
  dataEvento: "",
  horaInicio: "",
  horaFim: "",
  convidados: "",
  localEvento: "",
  desconto: "",
  sinal: "",
  sinalPrazo: "",
  restantePrazo: "",
  validade: "",
};

export const STATUS_PROPOSTA = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  aceita: "Aceita",
  recusada: "Recusada",
} as const;
export type StatusProposta = keyof typeof STATUS_PROPOSTA;

/** Quantas propostas por mês o plano Grátis pode criar (planos pagos: sem limite). */
export const LIMITE_PROPOSTAS_GRATIS_MES = 2;

/** Dias de validade sugeridos quando a proposta é criada. */
export const VALIDADE_PADRAO_DIAS = 7;

export const CATEGORIAS_PROPOSTA: Record<CategoriaContrato, { nome: string; resumo: string; titulo: string }> = {
  buffet: { nome: "Buffet", resumo: "Cardápio, convidados e equipe de serviço.", titulo: "Proposta de buffet" },
  decoracao: { nome: "Decoração", resumo: "Tema, montagem e retirada.", titulo: "Proposta de decoração" },
  animacao: { nome: "Animação e recreação", resumo: "Duração, recreadores e brincadeiras.", titulo: "Proposta de animação e recreação" },
  personagem_vivo: { nome: "Personagem vivo", resumo: "Personagem, tempo de apresentação e deslocamento.", titulo: "Proposta de personagem vivo" },
  foto_video: { nome: "Foto e vídeo", resumo: "Cobertura, entrega e prazo.", titulo: "Proposta de fotografia e vídeo" },
  espaco: { nome: "Locação de espaço", resumo: "Período, estrutura e regras do local.", titulo: "Proposta de locação de espaço" },
  generico: { nome: "Modelo genérico", resumo: "Serve para qualquer tipo de serviço.", titulo: "Proposta de serviços para evento" },
};

export function categoriaPropostaValida(c: string): c is CategoriaContrato {
  return c in CATEGORIAS_PROPOSTA;
}

/** Campos que se preenchem sozinhos no texto das seções: {{campo}}. */
export const CAMPOS_PROPOSTA: Array<{ chave: string; rotulo: string }> = [
  { chave: "cliente_nome", rotulo: "Nome do cliente" },
  { chave: "empresa_nome", rotulo: "Nome da empresa" },
  { chave: "data_evento", rotulo: "Data do evento" },
  { chave: "horario", rotulo: "Horário do evento" },
  { chave: "convidados", rotulo: "Nº de convidados" },
  { chave: "local_evento", rotulo: "Local do evento" },
  { chave: "valor_total", rotulo: "Valor total" },
  { chave: "sinal", rotulo: "Valor do sinal" },
  { chave: "sinal_prazo", rotulo: "Prazo do sinal" },
  { chave: "restante", rotulo: "Valor restante" },
  { chave: "restante_prazo", rotulo: "Prazo do restante" },
  { chave: "validade", rotulo: "Validade da proposta" },
  { chave: "pagamento_info", rotulo: "Dados para pagamento" },
];

export type LinhaTotal = { id: string; subtotal: number | null };
export type Totais = { linhas: LinhaTotal[]; subtotal: number; desconto: number; total: number };

/** Soma os itens (quantidade vazia vale 1; item sem valor não entra na conta) e aplica o desconto. */
export function calcularTotais(itens: ItemProposta[], descontoTexto: string): Totais {
  const linhas = itens.map((i) => {
    const valor = lerValor(i.valorUnit);
    if (valor === null) return { id: i.id, subtotal: null };
    const qtd = i.quantidade.trim() ? lerValor(i.quantidade) : 1;
    return { id: i.id, subtotal: Math.round(valor * (qtd ?? 1) * 100) / 100 };
  });
  const subtotal = linhas.reduce((s, l) => s + (l.subtotal ?? 0), 0);
  const desconto = Math.min(subtotal, lerValor(descontoTexto) ?? 0);
  return { linhas, subtotal, desconto, total: Math.round((subtotal - desconto) * 100) / 100 };
}

/** Valores dos campos automáticos; "" quando o dado ainda não foi preenchido. */
export function valoresDaProposta(
  dados: DadosProposta,
  itens: ItemProposta[],
  empresa: { razaoSocial: string; nomeFantasia: string; pagamentoInfo: string }
): Record<string, string> {
  const t = calcularTotais(itens, dados.desconto);
  const temValor = itens.some((i) => lerValor(i.valorUnit) !== null);
  const sinal = lerValor(dados.sinal);
  const restante = temValor ? Math.max(0, t.total - (sinal ?? 0)) : null;
  const horario =
    dados.horaInicio && dados.horaFim
      ? `das ${dados.horaInicio} às ${dados.horaFim}`
      : dados.horaInicio
        ? `a partir das ${dados.horaInicio}`
        : "";
  return {
    cliente_nome: dados.clienteNome.trim(),
    empresa_nome: empresa.nomeFantasia || empresa.razaoSocial,
    data_evento: dataBR(dados.dataEvento),
    horario,
    convidados: dados.convidados.trim(),
    local_evento: dados.localEvento.trim(),
    valor_total: temValor ? moeda(t.total) : "",
    sinal: sinal !== null ? moeda(sinal) : "",
    sinal_prazo: dataBR(dados.sinalPrazo),
    restante: restante !== null ? moeda(restante) : "",
    restante_prazo: dataBR(dados.restantePrazo),
    validade: dataBR(dados.validade),
    pagamento_info: empresa.pagamentoInfo.trim(),
  };
}

/** Rodapé discreto de toda proposta: a GetFesta é só a ferramenta. */
export const AVISO_PROPOSTA =
  "Proposta elaborada e enviada por meio da plataforma GetFesta (getfesta.com.br), que atua somente como ferramenta de apoio. A GetFesta não é parte desta proposta nem de eventual contrato, e não se responsabiliza por seu conteúdo, valores ou cumprimento, que são de responsabilidade exclusiva da empresa e do cliente.";

// ---------------------------------------------------------------------
// Modelos por categoria
// ---------------------------------------------------------------------

type SecaoBase = Omit<Secao, "id">;
type ItemBase = Omit<ItemProposta, "id">;

const APRESENTACAO: SecaoBase = {
  titulo: "Apresentação",
  texto:
    "Olá, {{cliente_nome}}! Obrigado pelo contato. Preparamos esta proposta com carinho para o seu evento do dia {{data_evento}}, {{horario}}, em {{local_evento}}, para {{convidados}} convidados.",
};

const PAGAMENTO: SecaoBase = {
  titulo: "Condições de pagamento",
  texto:
    "Valor total: {{valor_total}}. Para reservar a data, pedimos um sinal de {{sinal}} até {{sinal_prazo}}; o restante ({{restante}}) deve ser pago até {{restante_prazo}}.\nDados para pagamento: {{pagamento_info}}",
};

const VALIDADE: SecaoBase = {
  titulo: "Validade da proposta",
  texto:
    "Esta proposta é válida até {{validade}}. Depois dessa data, valores e disponibilidade da data podem ser reavaliados. A data só fica reservada após a confirmação do sinal.",
};

const inclui = (texto: string): SecaoBase => ({ titulo: "O que está incluso", texto });
const obs = (texto: string): SecaoBase => ({ titulo: "Observações importantes", texto });

const MODELOS: Record<CategoriaContrato, { secoes: SecaoBase[]; itens: ItemBase[] }> = {
  buffet: {
    itens: [
      { descricao: "Buffet completo (valor por convidado)", quantidade: "", valorUnit: "" },
      { descricao: "Bolo e doces", quantidade: "1", valorUnit: "" },
      { descricao: "Equipe de garçons", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Cardápio, equipe de serviço, montagem e organização do buffet, conforme os itens listados acima, além das louças e utensílios necessários ao serviço."),
      PAGAMENTO,
      obs("O número final de convidados deve ser confirmado até 7 dias antes do evento. Alterações de cardápio ou de quantidade estão sujeitas a ajuste de valor."),
      VALIDADE,
    ],
  },
  decoracao: {
    itens: [
      { descricao: "Decoração temática (montagem e retirada)", quantidade: "1", valorUnit: "" },
      { descricao: "Painel e mesa do bolo", quantidade: "1", valorUnit: "" },
      { descricao: "Arranjos e balões", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Projeto e montagem da decoração conforme o tema combinado, transporte e retirada do material ao final do evento."),
      PAGAMENTO,
      obs("A montagem depende de acesso ao local no horário combinado. Danos aos itens causados por convidados ou terceiros poderão ser cobrados."),
      VALIDADE,
    ],
  },
  animacao: {
    itens: [
      { descricao: "Animação com recreadores (2 horas)", quantidade: "1", valorUnit: "" },
      { descricao: "Brincadeiras, materiais e pintura facial", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Equipe de animação e recreação, brincadeiras e materiais utilizados nas atividades, pelo tempo combinado."),
      PAGAMENTO,
      obs("Atrasos no início do evento por parte do contratante não prorrogam o horário de término. Horas extras mediante disponibilidade da equipe e valor combinado."),
      VALIDADE,
    ],
  },
  personagem_vivo: {
    itens: [
      { descricao: "Apresentação de personagem vivo (1 hora)", quantidade: "1", valorUnit: "" },
      { descricao: "Taxa de deslocamento", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Apresentação do personagem com figurino completo, pelo tempo combinado, com intervalos sempre que necessário."),
      PAGAMENTO,
      obs("É necessário um espaço reservado para a troca de figurino e local adequado para a apresentação. O tempo de apresentação segue o combinado nos itens acima."),
      VALIDADE,
    ],
  },
  foto_video: {
    itens: [
      { descricao: "Cobertura fotográfica (4 horas)", quantidade: "1", valorUnit: "" },
      { descricao: "Galeria online com fotos editadas", quantidade: "1", valorUnit: "" },
      { descricao: "Vídeo-resumo do evento", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Cobertura do evento no horário combinado, edição e entrega do material no prazo e no formato informados."),
      PAGAMENTO,
      obs("O prazo de entrega conta a partir do dia do evento. O uso das imagens e os demais detalhes serão formalizados em contrato."),
      VALIDADE,
    ],
  },
  espaco: {
    itens: [
      { descricao: "Locação do espaço (5 horas)", quantidade: "1", valorUnit: "" },
      { descricao: "Taxa de limpeza", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Uso do espaço pelo período combinado, com a estrutura descrita nos itens acima."),
      PAGAMENTO,
      obs("As regras de uso, a limpeza e o horário de encerramento serão detalhados no contrato de locação."),
      VALIDADE,
    ],
  },
  generico: {
    itens: [
      { descricao: "Serviço 1", quantidade: "1", valorUnit: "" },
      { descricao: "Serviço 2", quantidade: "1", valorUnit: "" },
    ],
    secoes: [
      APRESENTACAO,
      inclui("Os serviços descritos nos itens acima."),
      PAGAMENTO,
      obs("Alterações no escopo podem alterar o valor. Os detalhes finais serão formalizados em contrato."),
      VALIDADE,
    ],
  },
};

export function modeloDaProposta(categoria: CategoriaContrato): { secoes: Secao[]; itens: ItemProposta[] } {
  const m = MODELOS[categoria];
  return {
    secoes: m.secoes.map((s) => ({ ...s, id: novoIdClausula() })),
    itens: m.itens.map((i) => ({ ...i, id: novoIdClausula() })),
  };
}
