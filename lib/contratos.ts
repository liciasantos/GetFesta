/** Contratos da empresa: modelos de cláusulas, campos automáticos e helpers.
 * Sem acesso a banco - é usado tanto no servidor quanto no editor (cliente). */

export type Clausula = { id: string; titulo: string; texto: string };

export type DadosContrato = {
  clienteNome: string;
  clienteCpf: string;
  clienteWhatsapp: string;
  clienteEmail: string;
  clienteEndereco: string;
  dataEvento: string; // AAAA-MM-DD
  horaInicio: string; // HH:MM
  horaFim: string;
  convidados: string;
  localEvento: string;
  servicos: string; // descrição dos serviços/itens
  valorTotal: string; // número como texto, ex: "3500" ou "3500,50"
  sinal: string;
  sinalPrazo: string; // AAAA-MM-DD
  restantePrazo: string; // AAAA-MM-DD
};

export const DADOS_VAZIOS: DadosContrato = {
  clienteNome: "",
  clienteCpf: "",
  clienteWhatsapp: "",
  clienteEmail: "",
  clienteEndereco: "",
  dataEvento: "",
  horaInicio: "",
  horaFim: "",
  convidados: "",
  localEvento: "",
  servicos: "",
  valorTotal: "",
  sinal: "",
  sinalPrazo: "",
  restantePrazo: "",
};

export type DadosEmpresaContrato = {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  logoUrl: string | null;
  endereco: string;
  representante: string;
  pagamentoInfo: string;
  foro: string;
  /** contato que aparece no topo do contrato (cai no perfil da empresa se vazio) */
  instagram: string;
  site: string;
  telefone: string;
};

export const STATUS_CONTRATO = {
  rascunho: "Rascunho",
  enviado: "Enviado",
  assinado: "Assinado",
} as const;
export type StatusContrato = keyof typeof STATUS_CONTRATO;

/** Quantos contratos por mês o plano Grátis pode criar (planos pagos: sem limite). */
export const LIMITE_CONTRATOS_GRATIS_MES = 2;

export const CATEGORIAS_CONTRATO = {
  buffet: { nome: "Buffet", resumo: "Cardápio, convidados, horário e equipe.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE BUFFET" },
  decoracao: { nome: "Decoração", resumo: "Tema, montagem, retirada e danos.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE DECORAÇÃO" },
  animacao: { nome: "Animação e recreação", resumo: "Duração, monitores e atrasos.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE ANIMAÇÃO E RECREAÇÃO" },
  personagem_vivo: { nome: "Personagem vivo", resumo: "Tempo, intervalo, figurino, conduta e atrasos.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS ARTÍSTICOS - PERSONAGEM VIVO" },
  foto_video: { nome: "Foto e vídeo", resumo: "Entrega, prazo e direitos de imagem.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE FOTOGRAFIA E VÍDEO" },
  espaco: { nome: "Locação de espaço", resumo: "Regras do local, limpeza e horário.", titulo: "CONTRATO DE LOCAÇÃO DE ESPAÇO PARA EVENTO" },
  generico: { nome: "Modelo genérico", resumo: "Serve para qualquer tipo de serviço.", titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS PARA EVENTO" },
} as const;
export type CategoriaContrato = keyof typeof CATEGORIAS_CONTRATO;

export function categoriaValida(c: string): c is CategoriaContrato {
  return c in CATEGORIAS_CONTRATO;
}

/** Campos que se preenchem sozinhos no texto das cláusulas: {{campo}}. */
export const CAMPOS_AUTOMATICOS: Array<{ chave: string; rotulo: string }> = [
  { chave: "cliente_nome", rotulo: "Nome do cliente" },
  { chave: "cliente_cpf", rotulo: "CPF do cliente" },
  { chave: "empresa_nome", rotulo: "Nome da empresa" },
  { chave: "empresa_cnpj", rotulo: "CNPJ da empresa" },
  { chave: "data_evento", rotulo: "Data do evento" },
  { chave: "horario", rotulo: "Horário do evento" },
  { chave: "convidados", rotulo: "Nº de convidados" },
  { chave: "local_evento", rotulo: "Local do evento" },
  { chave: "servicos", rotulo: "Serviços contratados" },
  { chave: "valor_total", rotulo: "Valor total" },
  { chave: "sinal", rotulo: "Valor do sinal" },
  { chave: "sinal_prazo", rotulo: "Prazo do sinal" },
  { chave: "restante", rotulo: "Valor restante" },
  { chave: "restante_prazo", rotulo: "Prazo do restante" },
  { chave: "pagamento_info", rotulo: "Dados para pagamento" },
  { chave: "foro", rotulo: "Foro (cidade)" },
];

/** Converte "3500", "3.500,50" ou "3500.5" em número; vazio/inválido = null. */
export function lerValor(texto: string): number | null {
  const t = texto.trim().replace(/[R$\s]/g, "");
  if (!t) return null;
  const normal = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normal);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function moeda(n: number): string {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dataBR(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export function dataPorExtenso(d: Date): string {
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

/** Valores dos campos automáticos; "" quando o dado ainda não foi preenchido. */
export function valoresDosCampos(dados: DadosContrato, empresa: DadosEmpresaContrato): Record<string, string> {
  const total = lerValor(dados.valorTotal);
  const sinal = lerValor(dados.sinal);
  const restante = total !== null ? Math.max(0, total - (sinal ?? 0)) : null;
  const horario =
    dados.horaInicio && dados.horaFim
      ? `das ${dados.horaInicio} às ${dados.horaFim}`
      : dados.horaInicio
        ? `a partir das ${dados.horaInicio}`
        : "";
  return {
    cliente_nome: dados.clienteNome.trim(),
    cliente_cpf: dados.clienteCpf.trim(),
    empresa_nome: empresa.razaoSocial || empresa.nomeFantasia,
    empresa_cnpj: empresa.cnpj,
    data_evento: dataBR(dados.dataEvento),
    horario,
    convidados: dados.convidados.trim(),
    local_evento: dados.localEvento.trim(),
    servicos: dados.servicos.trim(),
    valor_total: total !== null ? moeda(total) : "",
    sinal: sinal !== null ? moeda(sinal) : "",
    sinal_prazo: dataBR(dados.sinalPrazo),
    restante: restante !== null ? moeda(restante) : "",
    restante_prazo: dataBR(dados.restantePrazo),
    pagamento_info: empresa.pagamentoInfo.trim(),
    foro: empresa.foro.trim(),
  };
}

export type PedacoTexto = { texto: string; campo?: string; vazio?: boolean };

/** Quebra o texto de uma cláusula em pedaços: texto comum e campos já
 * preenchidos (para a prévia destacar o que veio dos dados). */
export function montarTexto(texto: string, valores: Record<string, string>): PedacoTexto[] {
  const out: PedacoTexto[] = [];
  const re = /\{\{\s*([a-z_]+)\s*\}\}/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) out.push({ texto: texto.slice(ultimo, m.index) });
    const chave = m[1];
    if (chave in valores) {
      const v = valores[chave];
      out.push(v ? { texto: v, campo: chave } : { texto: `[${CAMPOS_AUTOMATICOS.find((c) => c.chave === chave)?.rotulo ?? chave}]`, campo: chave, vazio: true });
    } else {
      out.push({ texto: m[0] });
    }
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) out.push({ texto: texto.slice(ultimo) });
  return out;
}

/** Texto final em string simples (para WhatsApp/cópia). */
export function textoPreenchido(texto: string, valores: Record<string, string>): string {
  return montarTexto(texto, valores)
    .map((p) => p.texto)
    .join("");
}

export function ordinal(n: number): string {
  return n <= 9 ? `${n}ª` : `${n}`;
}

let contador = 0;
export function novoIdClausula(): string {
  contador += 1;
  return `c${Date.now().toString(36)}${contador}${Math.random().toString(36).slice(2, 5)}`;
}

type ClausulaBase = Omit<Clausula, "id">;

const OBJETO = (o: string): ClausulaBase => ({ titulo: "Do objeto", texto: o });
const DATA_LOCAL: ClausulaBase = {
  titulo: "Da data, do horário e do local",
  texto: "O evento acontecerá no dia {{data_evento}}, {{horario}}, no endereço {{local_evento}}, para aproximadamente {{convidados}} convidados.",
};
const PAGAMENTO: ClausulaBase = {
  titulo: "Do valor e do pagamento",
  texto:
    "O valor total dos serviços é de {{valor_total}}, pago da seguinte forma: sinal de {{sinal}} até {{sinal_prazo}} e o restante, {{restante}}, até {{restante_prazo}}. Dados para pagamento: {{pagamento_info}}. O atraso no pagamento poderá gerar multa de 2% sobre o valor em atraso, mais juros de 1% ao mês.",
};
const CANCELAMENTO: ClausulaBase = {
  titulo: "Do cancelamento e da remarcação",
  texto:
    "O CONTRATANTE poderá remarcar a data, sujeito à disponibilidade da CONTRATADA, com aviso de pelo menos 15 dias. Em caso de cancelamento pelo CONTRATANTE, o sinal não será devolvido, pois cobre a reserva da data e os custos já assumidos. Se o cancelamento for feito pela CONTRATADA, o valor já pago será devolvido integralmente.",
};
const IMAGEM: ClausulaBase = {
  titulo: "Do uso de imagem",
  texto:
    "A CONTRATADA poderá registrar e divulgar fotos e vídeos do seu trabalho no evento em seu site e redes sociais, sem identificar o CONTRATANTE. Imagens de crianças só serão divulgadas com autorização dos pais ou responsáveis, que poderá ser negada por escrito a qualquer momento.",
};
const FORO: ClausulaBase = {
  titulo: "Do foro",
  texto: "As partes elegem o foro da comarca de {{foro}} para resolver qualquer dúvida deste contrato, renunciando a qualquer outro.",
};

const MODELOS: Record<CategoriaContrato, ClausulaBase[]> = {
  buffet: [
    OBJETO("A CONTRATADA prestará serviços de buffet para o evento descrito neste contrato, conforme o seguinte combinado: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Do número de convidados",
      texto:
        "O valor foi calculado para {{convidados}} convidados. O CONTRATANTE deve confirmar o número final com a CONTRATADA até 7 dias antes do evento. Convidados a mais serão cobrados à parte, conforme o valor por pessoa combinado.",
    },
    {
      titulo: "Da equipe e dos itens do buffet",
      texto:
        "A CONTRATADA fornecerá a equipe, os alimentos, as bebidas e os utensílios descritos no combinado. O serviço será servido durante o horário do evento, com tolerância de 30 minutos para montagem e desmontagem.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    IMAGEM,
    FORO,
  ],
  decoracao: [
    OBJETO("A CONTRATADA realizará a decoração do evento, conforme o seguinte combinado: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Da montagem e da retirada",
      texto:
        "A CONTRATADA fará a montagem antes do horário do evento e a retirada logo após o seu término. O CONTRATANTE deve garantir o acesso ao local, sem custo, nos horários combinados.",
    },
    {
      titulo: "Do cuidado e dos danos aos itens",
      texto:
        "Os itens de decoração são de propriedade da CONTRATADA e serão entregues em bom estado. Em caso de perda ou dano causado por convidados ou por mau uso, o CONTRATANTE pagará o valor de reposição do item.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    IMAGEM,
    FORO,
  ],
  animacao: [
    OBJETO("A CONTRATADA prestará serviços de animação e recreação para o evento, conforme o seguinte combinado: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Da duração e da equipe",
      texto:
        "A atividade terá a duração combinada, com a equipe de monitores descrita no combinado. O CONTRATANTE deve garantir um espaço adequado e seguro e a presença de um adulto responsável durante as atividades.",
    },
    {
      titulo: "Dos atrasos",
      texto:
        "Caso o evento comece mais de 30 minutos depois do horário combinado por motivo do CONTRATANTE, o tempo da atividade poderá ser reduzido, sem desconto no valor, ou prorrogado mediante pagamento de hora adicional.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    IMAGEM,
    FORO,
  ],
  personagem_vivo: [
    OBJETO(
      "A CONTRATADA prestará serviço artístico de personagem vivo para o evento, conforme o seguinte combinado: {{servicos}}. A participação consiste na presença e interação do personagem durante o período contratado, incluindo um intervalo de 30 (trinta) minutos para descanso e hidratação do profissional."
    ),
    DATA_LOCAL,
    {
      titulo: "Dos locais e da logística",
      texto:
        "A prestação de serviço ocorrerá no endereço do evento informado neste contrato. Toda a logística de transporte e deslocamento do personagem e da equipe é de inteira e exclusiva responsabilidade da CONTRATADA.",
    },
    {
      titulo: "Da autorização de uso de imagem",
      texto:
        "A CONTRATADA autoriza a captação e a utilização da imagem do personagem pelo CONTRATANTE, para fins de registro e divulgação do evento em redes sociais, sites e meios digitais, sem fins comerciais. A CONTRATADA também poderá divulgar fotos e vídeos da apresentação em seu portfólio, sem identificar o CONTRATANTE. Imagens de crianças só serão divulgadas com autorização dos pais ou responsáveis.",
    },
    PAGAMENTO,
    {
      titulo: "Das responsabilidades",
      texto:
        "O CONTRATANTE se responsabiliza por fornecer água e suporte básico (espaço reservado para troca de roupa) aos profissionais no local e por garantir condições adequadas e seguras para a atuação artística. A CONTRATADA se compromete a disponibilizar o profissional devidamente caracterizado como o personagem combinado e a cumprir rigorosamente o período contratado, respeitando o intervalo de descanso e hidratação do ator.",
    },
    {
      titulo: "Do cancelamento e da rescisão",
      texto:
        "O presente contrato poderá ser rescindido por qualquer uma das partes. Cancelamento com mais de 30 dias de antecedência: devolução integral do sinal. Cancelamento com menos de 30 dias de antecedência: o valor do sinal não será reembolsado e será cobrada multa de 50% (cinquenta por cento) do valor total do contrato. Se o cancelamento for feito pela CONTRATADA, o valor já pago será devolvido integralmente.",
    },
    FORO,
    {
      titulo: "Da interrupção por conduta inadequada",
      texto:
        "A CONTRATADA se reserva o direito de interromper imediatamente a prestação do serviço caso ocorra qualquer tipo de agressão, assédio moral ou físico, ou conduta inadequada direcionada aos atores, à equipe ou ao produtor no local do evento. Nessa hipótese, o serviço será considerado integralmente prestado para fins de pagamento, sendo devido o valor total contratado, ainda que não seja cumprido todo o tempo previsto.",
    },
    {
      titulo: "Do atraso",
      texto:
        "Em caso de atraso superior a 15 (quinze) minutos no início da apresentação por responsabilidade do CONTRATANTE, o tempo contratado será considerado como iniciado, não havendo compensação ao final.",
    },
    {
      titulo: "Da prorrogação do serviço",
      texto:
        "A prorrogação do tempo contratado estará sujeita à disponibilidade da CONTRATADA e poderá ser cobrada à parte, mediante acordo prévio entre as partes.",
    },
    {
      titulo: "Das condições de trabalho",
      texto:
        "A atuação do personagem contará com um intervalo de 30 (trinta) minutos dentro do período contratado para hidratação e descanso do profissional, sem prejuízo da qualidade do serviço prestado.",
    },
    {
      titulo: "Da segurança do personagem",
      texto:
        "O CONTRATANTE se compromete a zelar pela integridade física do personagem e da equipe, devendo orientar os convidados a evitar ações como puxões, empurrões ou qualquer contato inadequado.",
    },
    {
      titulo: "Dos danos ao figurino",
      texto:
        "Em caso de danos ao figurino, acessórios ou equipamentos utilizados na prestação do serviço, causados por convidados ou terceiros no evento, o CONTRATANTE será responsável pelo ressarcimento integral dos prejuízos.",
    },
    {
      titulo: "Das condições do ambiente",
      texto:
        "O CONTRATANTE deverá garantir condições adequadas para a realização do serviço, incluindo espaço apropriado, ventilação e proteção contra intempéries.",
    },
    {
      titulo: "Da pontualidade da contratada",
      texto:
        "A CONTRATADA compromete-se a chegar ao local do evento com antecedência mínima de 15 (quinze) minutos para preparação e início pontual da prestação do serviço.",
    },
  ],
  foto_video: [
    OBJETO("A CONTRATADA realizará a cobertura em fotografia e/ou vídeo do evento, conforme o seguinte combinado: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Da entrega do material",
      texto:
        "O material tratado será entregue em até 30 dias após o evento, por link digital. A CONTRATADA guardará os arquivos por 6 meses; depois disso, não garante a existência de cópias.",
    },
    {
      titulo: "Dos direitos de imagem e autoria",
      texto:
        "Os direitos autorais do material pertencem à CONTRATADA. O CONTRATANTE pode usá-lo para fins pessoais e divulgá-lo citando o crédito. A CONTRATADA poderá usar o material como portfólio, observando a cláusula de uso de imagem.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    IMAGEM,
    FORO,
  ],
  espaco: [
    OBJETO("A CONTRATADA cederá ao CONTRATANTE o uso do espaço para a realização do evento, conforme o seguinte combinado: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Das regras de uso do espaço",
      texto:
        "O CONTRATANTE deve respeitar o horário, a capacidade máxima de pessoas, as regras de som e as normas de segurança do local. É proibido fixar itens nas paredes ou alterar a estrutura sem autorização da CONTRATADA.",
    },
    {
      titulo: "Da limpeza e dos danos",
      texto:
        "O espaço será entregue limpo e em bom estado e deve ser devolvido nas mesmas condições. Danos causados ao espaço, aos móveis ou aos equipamentos serão pagos pelo CONTRATANTE pelo valor do conserto ou da reposição.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    FORO,
  ],
  generico: [
    OBJETO("A CONTRATADA prestará ao CONTRATANTE os seguintes serviços para o evento: {{servicos}}."),
    DATA_LOCAL,
    {
      titulo: "Das responsabilidades",
      texto:
        "A CONTRATADA se compromete a prestar os serviços com qualidade e dentro do horário combinado. O CONTRATANTE se compromete a fornecer as informações e as condições necessárias para a execução dos serviços.",
    },
    PAGAMENTO,
    CANCELAMENTO,
    IMAGEM,
    FORO,
  ],
};

export function clausulasDoModelo(categoria: CategoriaContrato): Clausula[] {
  return MODELOS[categoria].map((c) => ({ ...c, id: novoIdClausula() }));
}

/** Aviso discreto no rodapé de todo contrato gerado: a GetFesta é só a ferramenta
 * (não é parte, não dá assessoria jurídica e não responde pelo conteúdo). */
export const AVISO_GETFESTA =
  "Documento elaborado e enviado por meio da plataforma GetFesta (getfesta.com.br), que atua somente como ferramenta de apoio. A GetFesta não é parte deste contrato, não presta assessoria jurídica e não se responsabiliza por seu conteúdo, validade ou cumprimento, que são de responsabilidade exclusiva das partes.";

/** Telefone brasileiro legível: 21987650099 -> (21) 98765-0099. Outros formatos ficam como estão. */
export function formatarTelefone(v: string): string {
  const d = v.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return v.trim();
}

/** Qual modelo de contrato/proposta combina com cada categoria que a empresa
 * escolhe no perfil. Categoria sem modelo próprio (papelaria, brindes, música...)
 * cai no modelo genérico, que a empresa edita à vontade. */
const MODELO_POR_CATEGORIA_EMPRESA: Record<string, CategoriaContrato> = {
  buffet: "buffet",
  estacoes: "buffet",
  decoracao: "decoracao",
  decoracao_pegue_monte: "decoracao",
  baloes: "decoracao",
  centro_de_mesa: "decoracao",
  animacao: "animacao",
  brinquedos: "animacao",
  personagens_vivos: "personagem_vivo",
  fotografia: "foto_video",
  sitios: "espaco",
  saloes: "espaco",
};

/** Separa os modelos em "do seu tipo de trabalho" e "outros", a partir das
 * categorias da empresa. O modelo genérico (básico) entra sempre em destaque,
 * para quem não tem modelo específico poder editar o básico. */
export function modelosParaEmpresa(slugsCategorias: string[]): { destaque: CategoriaContrato[]; outros: CategoriaContrato[] } {
  const destaque: CategoriaContrato[] = [];
  for (const slug of slugsCategorias) {
    const m = MODELO_POR_CATEGORIA_EMPRESA[slug];
    if (m && !destaque.includes(m)) destaque.push(m);
  }
  destaque.push("generico");
  const outros = (Object.keys(CATEGORIAS_CONTRATO) as CategoriaContrato[]).filter((k) => !destaque.includes(k));
  return { destaque, outros };
}
