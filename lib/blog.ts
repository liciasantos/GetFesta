/** Blog da GetFesta: dicas de festa, fornecedores e inspiração. Os artigos
 * ficam aqui no código (poucos, revisados com calma); cada um vira uma página
 * em /blog/[slug] e entra no sitemap. */

export type Bloco =
  | { tipo: "p"; texto: string }
  | { tipo: "h2"; texto: string }
  | { tipo: "lista"; itens: string[] }
  | { tipo: "dica"; titulo: string; texto: string };

export type Artigo = {
  slug: string;
  titulo: string;
  resumo: string;
  categoria: string;
  /** YYYY-MM-DD */
  data: string;
  minutosLeitura: number;
  capa: { emoji: string; de: string; para: string };
  blocos: Bloco[];
  cta: { texto: string; botao: string; href: string };
};

export const ARTIGOS: Artigo[] = [
  {
    slug: "por-que-fazer-a-festa-do-seu-filho-e-importante",
    titulo: "Por que fazer a festa do seu filho é importante?",
    resumo:
      "Mais do que bolo e balões: a festa de aniversário marca a memória da criança, fortalece laços e celebra uma fase que não volta. Veja por que vale a pena e como fazer sem estourar o orçamento.",
    categoria: "Festa infantil",
    data: "2026-11-28",
    minutosLeitura: 5,
    capa: { emoji: "🎂", de: "#ff6b4a", para: "#ffb800" },
    blocos: [
      {
        tipo: "p",
        texto:
          "Toda família já se perguntou: vale mesmo a pena fazer festa? Dá trabalho, tem custo e, quando a criança é pequena, muita gente acha que ela nem vai lembrar. Mas a festa de aniversário vai muito além do dia em si. Ela é um ritual, e rituais têm um papel importante na infância.",
      },
      { tipo: "h2", texto: "1. A criança se sente vista e celebrada" },
      {
        tipo: "p",
        texto:
          "Ter um dia em que as pessoas se reúnem por causa dela ajuda a criança a perceber que é importante para a família e para os amigos. Escolher o tema, ajudar a montar a decoração e contar os dias até a festa também fazem parte dessa experiência. A expectativa é tão especial quanto a festa.",
      },
      { tipo: "h2", texto: "2. Memórias que ficam para a família inteira" },
      {
        tipo: "p",
        texto:
          "Mesmo quando a criança é muito pequena para lembrar, as fotos e os vídeos viram parte da história dela. Anos depois, rever o primeiro aniversário, o tema de super-herói dos 5 anos ou a festa do pijama dos 10 é uma forma de reviver cada fase. E os pais, avós e padrinhos guardam essas lembranças junto.",
      },
      { tipo: "h2", texto: "3. Convivência e amizades" },
      {
        tipo: "p",
        texto:
          "A festa junta primos, colegas da escola, vizinhos e famílias que às vezes só se encontram nessas ocasiões. Para a criança, é uma chance de brincar em grupo, dividir, receber os amigos e aprender a ser anfitriã. Para os adultos, é um momento de reencontro.",
      },
      { tipo: "h2", texto: "4. Marcar a passagem do tempo" },
      {
        tipo: "p",
        texto:
          "Cada aniversário fecha um ciclo: o primeiro passo, a primeira palavra, o início da escola, a primeira bicicleta. Celebrar ajuda a família a parar e reconhecer o quanto a criança cresceu, algo que no corre-corre do dia a dia passa sem ninguém perceber.",
      },
      {
        tipo: "dica",
        titulo: "Festa importante não precisa ser festa cara",
        texto:
          "O que a criança lembra é da presença das pessoas, da brincadeira e do clima. Uma festa menor, bem organizada e com o tema que ela escolheu costuma valer mais do que uma festa enorme feita no aperto.",
      },
      { tipo: "h2", texto: "Como fazer sem estresse (e sem estourar o orçamento)" },
      {
        tipo: "lista",
        itens: [
          "Defina primeiro o número de convidados: ele decide o espaço, a comida e boa parte do custo.",
          "Deixe a criança escolher o tema. Ela se sente parte da festa e a decoração fica com a cara dela.",
          "Priorize o que mais importa para vocês: animação, bolo, decoração ou espaço. Nem tudo precisa ser premium.",
          "Peça vários orçamentos e compare. Diferença de preço entre fornecedores da mesma região é comum.",
          "Contrate com antecedência, principalmente em meses concorridos e fins de semana.",
          "Use a calculadora de festa para estimar comida e bebida e evitar desperdício.",
        ],
      },
      {
        tipo: "p",
        texto:
          "No fim, a festa é um presente para a criança e para quem ama ela. Com planejamento, dá para fazer um dia inesquecível do tamanho do seu bolso.",
      },
    ],
    cta: {
      texto: "Receba orçamentos de buffets, decoradores, animadores e outros fornecedores da sua região, sem custo.",
      botao: "Pedir orçamentos grátis",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "festa-ou-viagem-como-decidir",
    titulo: "Festa ou viagem? Como decidir sem culpa",
    resumo:
      "A pergunta que sempre volta nas redes sociais: gastar com a festa de aniversário ou levar a família para viajar? Não existe resposta certa, mas existem boas perguntas para decidir.",
    categoria: "Planejamento",
    data: "2026-11-28",
    minutosLeitura: 6,
    capa: { emoji: "✈️", de: "#3d8bff", para: "#ff6b4a" },
    blocos: [
      {
        tipo: "p",
        texto:
          "É só chegar perto do aniversário, de 15 anos, de casamento ou de bodas que o debate aparece: \"Com esse dinheiro dava para fazer uma viagem!\". Nas redes sociais, cada lado defende o seu ponto com paixão. A verdade é que as duas escolhas podem ser ótimas. O que muda é o objetivo de cada família.",
      },
      { tipo: "h2", texto: "O que a festa oferece" },
      {
        tipo: "lista",
        itens: [
          "Reunir muita gente querida no mesmo lugar, inclusive quem você raramente vê.",
          "Celebrar em comunidade: avós, amigos da escola, padrinhos, colegas.",
          "Um marco com fotos, vídeo e lembranças compartilhadas por todos.",
          "Dá para ajustar o tamanho: de um almoço para 20 pessoas a uma grande festa.",
        ],
      },
      { tipo: "h2", texto: "O que a viagem oferece" },
      {
        tipo: "lista",
        itens: [
          "Tempo de qualidade só com o núcleo familiar, longe da rotina.",
          "Experiências novas: lugares, culturas, comidas.",
          "Menos trabalho de organização de convidados.",
          "Memórias vividas por poucos, mas por vários dias.",
        ],
      },
      { tipo: "h2", texto: "5 perguntas para decidir" },
      {
        tipo: "lista",
        itens: [
          "O que o aniversariante quer? Pergunte. Crianças maiores e adolescentes costumam ter opinião bem clara.",
          "Para quem é a comemoração? Se a ideia é reunir pessoas, a festa ganha. Se é estar juntos sem distração, a viagem.",
          "É uma data marco? 1 ano, 15 anos, bodas de prata e formaturas costumam pedir uma celebração com mais gente.",
          "Qual é o orçamento real? Coloque no papel os dois cenários completos, sem esquecer transporte, hospedagem e alimentação da viagem.",
          "Daqui a 10 anos, do que vocês gostariam de lembrar?",
        ],
      },
      {
        tipo: "dica",
        titulo: "E se der para ter os dois?",
        texto:
          "Muitas famílias fazem uma festa menor e mais intimista e guardam parte do valor para um passeio curto. Outras viajam e fazem um bolo com os amigos na volta. Não precisa ser tudo ou nada.",
      },
      { tipo: "h2", texto: "Se a escolha for a festa" },
      {
        tipo: "p",
        texto:
          "Planejar bem é o que faz o dinheiro render. Compare orçamentos de mais de um fornecedor, negocie pacotes e calcule direitinho a quantidade de comida e bebida para não pagar por sobra. Com isso, muitas vezes a festa sai bem mais em conta do que você imaginava, e às vezes até sobra para aquela viagem.",
      },
      {
        tipo: "p",
        texto:
          "No fim, a melhor escolha é a que faz sentido para a sua família. O importante é celebrar, do jeito que for.",
      },
    ],
    cta: {
      texto: "Vai de festa? Publique seu pedido e compare orçamentos de fornecedores da sua região, sem custo.",
      botao: "Comparar orçamentos",
      href: "/publicar-pedido",
    },
  },
];

export function getArtigo(slug: string): Artigo | undefined {
  return ARTIGOS.find((a) => a.slug === slug);
}

export function formatarDataArtigo(data: string): string {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
