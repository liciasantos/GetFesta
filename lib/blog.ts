/** Blog da GetFesta: dicas de festa, fornecedores e inspiração. Os artigos
 * ficam aqui no código; cada um vira uma página em /blog/[slug] e entra no
 * sitemap. Textos curtos, em blocos visuais (passo a passo, cartões de tema,
 * perguntas frequentes) - quem chega pelo Google quer achar a resposta rápido.
 * A ordem do array é a ordem de exibição (o primeiro aparece primeiro na home). */

export type Tema = {
  nome: string;
  emoji: string;
  /** 3 cores da paleta sugerida (hex) */
  cores: [string, string, string];
  idade: string;
  dica: string;
};

export type Bloco =
  | { tipo: "p"; texto: string }
  | { tipo: "h2"; texto: string }
  | { tipo: "lista"; itens: string[] }
  | { tipo: "dica"; titulo: string; texto: string }
  /** passo a passo numerado, em cartões */
  | { tipo: "passos"; itens: { titulo: string; texto: string }[] }
  /** cartões de tema: emoji, paleta de cores, idade e dica */
  | { tipo: "temas"; numerado?: boolean; itens: Tema[] }
  /** perguntas frequentes (também vira FAQPage para o Google) */
  | { tipo: "faq"; itens: { p: string; r: string }[] };

export type Artigo = {
  slug: string;
  titulo: string;
  /** frase para o Google e para a prévia no WhatsApp (até ~155 caracteres) */
  resumo: string;
  /** "Em 30 segundos": 2 a 4 pontos para quem não vai ler tudo */
  emResumo: string[];
  categoria: string;
  /** YYYY-MM-DD */
  data: string;
  minutosLeitura: number;
  capa: { emoji: string; de: string; para: string };
  /** foto da capa (public/blog/<slug>.webp, já reduzida); sem ela cai no gradiente com emoji */
  imagem?: string;
  blocos: Bloco[];
  cta: { texto: string; botao: string; href: string };
};

export const ARTIGOS: Artigo[] = [
  {
    slug: "temas-de-festa-infantil-mais-procurados-2026",
    imagem: "/blog/temas-de-festa-infantil-mais-procurados-2026.webp",
    titulo: "5 temas de festa infantil mais procurados em 2026",
    resumo:
      "Stitch, Homem-Aranha, Patrulha Canina, Moana e Casa Mágica da Gabby: veja os temas de festa infantil em alta em 2026, com cores e dicas de decoração.",
    emResumo: [
      "Stitch segue no topo entre os temas mais pedidos.",
      "Heróis (Homem-Aranha e Vingadores) lideram entre os meninos.",
      "Safari, Circo e Fazendinha continuam ótimos para qualquer idade.",
    ],
    categoria: "Temas de festa",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "🎈", de: "#3d8bff", para: "#7bd3ff" },
    blocos: [
      {
        tipo: "p",
        texto:
          "Escolher o tema é a parte mais divertida da festa. Separamos os 5 temas infantis que mais aparecem nos pedidos e nas buscas em 2026, com a paleta de cores e uma dica para cada um.",
      },
      { tipo: "h2", texto: "Os 5 temas em alta" },
      {
        tipo: "temas",
        numerado: true,
        itens: [
          {
            nome: "Stitch",
            emoji: "💙",
            cores: ["#3d7bd9", "#9ed0ff", "#ff8fb1"],
            idade: "3 a 10 anos",
            dica: "Azul com toques de rosa e folhagens tropicais. Fica lindo com balões em degradê.",
          },
          {
            nome: "Homem-Aranha e heróis",
            emoji: "🕷️",
            cores: ["#d62828", "#1d4e89", "#111111"],
            idade: "3 a 9 anos",
            dica: "Teia na mesa do bolo e máscaras para os convidados viram a brincadeira da festa.",
          },
          {
            nome: "Patrulha Canina",
            emoji: "🐶",
            cores: ["#1f6fd1", "#e63946", "#ffc93c"],
            idade: "2 a 6 anos",
            dica: "Cada criança pode ganhar um distintivo de filhote. Ótimo para os pequenos.",
          },
          {
            nome: "Moana",
            emoji: "🌊",
            cores: ["#1fa6a1", "#f4a261", "#2a9d8f"],
            idade: "3 a 8 anos",
            dica: "Folhas, flores e areia: funciona muito bem em festa ao ar livre ou na piscina.",
          },
          {
            nome: "Casa Mágica da Gabby",
            emoji: "🐱",
            cores: ["#c77dff", "#ff8fab", "#ffd6ff"],
            idade: "2 a 6 anos",
            dica: "Lilás e rosa com muitos gatinhos. Uma oficina de pulseiras é sucesso garantido.",
          },
        ],
      },
      { tipo: "h2", texto: "Também em alta" },
      {
        tipo: "lista",
        itens: [
          "Hot Wheels: carrinhos, pista e bandeira quadriculada.",
          "Frozen: azul gelo, branco e prata.",
          "Minions: amarelo e azul, divertido para todas as idades.",
        ],
      },
      { tipo: "h2", texto: "Clássicos que nunca saem de moda" },
      {
        tipo: "temas",
        itens: [
          { nome: "Safari", emoji: "🦁", cores: ["#c9a227", "#6a994e", "#f2e8cf"], idade: "1 a 6 anos", dica: "Perfeito para o primeiro aninho." },
          { nome: "Circo", emoji: "🎪", cores: ["#e63946", "#f1faee", "#ffb703"], idade: "1 a 7 anos", dica: "Pipoca e algodão-doce combinam com o tema." },
          { nome: "Fazendinha", emoji: "🐮", cores: ["#6a994e", "#bc6c25", "#fefae0"], idade: "1 a 5 anos", dica: "Fica ótimo em sítio ou chácara." },
          { nome: "Sereia", emoji: "🧜‍♀️", cores: ["#48cae4", "#c77dff", "#ffafcc"], idade: "3 a 10 anos", dica: "Escamas e conchas na decoração." },
          { nome: "Princesas", emoji: "👑", cores: ["#ffafcc", "#cdb4db", "#ffd166"], idade: "2 a 8 anos", dica: "Coroas para todas as convidadas." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Dica de ouro",
        texto:
          "Temas da moda esgotam rápido nas lojas de locação e de decoração. Reserve com 1 a 2 meses de antecedência, principalmente para festas em fim de semana.",
      },
      {
        tipo: "faq",
        itens: [
          {
            p: "Qual o tema de festa infantil mais pedido em 2026?",
            r: "O Stitch aparece no topo, seguido dos super-heróis, como o Homem-Aranha. Patrulha Canina, Moana e Casa Mágica da Gabby também estão entre os mais procurados.",
          },
          {
            p: "Qual tema serve para menino e menina?",
            r: "Safari, Circo, Fazendinha, Stitch e Minions agradam a todos e funcionam em várias idades.",
          },
          {
            p: "Com quanto tempo devo escolher o tema?",
            r: "O ideal é decidir de 2 a 3 meses antes, para conseguir reservar a decoração e o bolo no tema.",
          },
        ],
      },
    ],
    cta: {
      texto: "Já escolheu o tema? Receba orçamentos de decoração, bolo e animação no tema da festa, sem custo.",
      botao: "Pedir orçamentos grátis",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "pegue-e-monte-temas-mais-alugados-2026",
    imagem: "/blog/pegue-e-monte-temas-mais-alugados-2026.webp",
    titulo: "10 temas de pegue e monte mais alugados em 2026",
    resumo:
      "O que é pegue e monte, os 10 temas mais alugados em 2026 e o passo a passo para alugar e montar a decoração da festa sem dor de cabeça.",
    emResumo: [
      "Pegue e monte é a decoração alugada que você mesmo busca e monta.",
      "Stitch, Homem-Aranha e Patrulha Canina estão entre os mais alugados.",
      "Reserve cedo: os temas da moda acabam primeiro.",
    ],
    categoria: "Decoração",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "📦", de: "#ff6b4a", para: "#ffb800" },
    blocos: [
      {
        tipo: "p",
        texto:
          "Pegue e monte é a decoração de festa alugada em kit: painel, toalha, boleira, bandejas e enfeites do tema. Você busca na loja, monta em casa ou no salão e devolve depois. É prático e sai bem mais barato do que comprar tudo.",
      },
      { tipo: "h2", texto: "Os 10 temas mais alugados" },
      {
        tipo: "temas",
        numerado: true,
        itens: [
          { nome: "Stitch", emoji: "💙", cores: ["#3d7bd9", "#9ed0ff", "#ff8fb1"], idade: "3 a 10 anos", dica: "O mais disputado do ano: reserve primeiro." },
          { nome: "Homem-Aranha", emoji: "🕷️", cores: ["#d62828", "#1d4e89", "#111111"], idade: "3 a 9 anos", dica: "Painel de cidade com teias faz sucesso nas fotos." },
          { nome: "Patrulha Canina", emoji: "🐶", cores: ["#1f6fd1", "#e63946", "#ffc93c"], idade: "2 a 6 anos", dica: "Kits costumam vir com os bonecos dos filhotes." },
          { nome: "Hot Wheels", emoji: "🏎️", cores: ["#ff6b00", "#1d3557", "#ffd60a"], idade: "3 a 8 anos", dica: "Complete com carrinhos da própria criança." },
          { nome: "Frozen", emoji: "❄️", cores: ["#a2d2ff", "#ffffff", "#bde0fe"], idade: "3 a 8 anos", dica: "Luzinhas de LED deixam a mesa mágica." },
          { nome: "Minions", emoji: "🍌", cores: ["#ffd60a", "#1d4e89", "#adb5bd"], idade: "2 a 10 anos", dica: "Tema alegre que agrada crianças e adultos." },
          { nome: "Moana", emoji: "🌊", cores: ["#1fa6a1", "#f4a261", "#2a9d8f"], idade: "3 a 8 anos", dica: "Combine com folhagens naturais." },
          { nome: "Casa Mágica da Gabby", emoji: "🐱", cores: ["#c77dff", "#ff8fab", "#ffd6ff"], idade: "2 a 6 anos", dica: "Lilás e rosa, ótimo para festas pequenas." },
          { nome: "Safari", emoji: "🦁", cores: ["#c9a227", "#6a994e", "#f2e8cf"], idade: "1 a 6 anos", dica: "Campeão no primeiro aninho." },
          { nome: "Fazendinha", emoji: "🐮", cores: ["#6a994e", "#bc6c25", "#fefae0"], idade: "1 a 5 anos", dica: "Fica lindo com fardos de feno e xadrez." },
        ],
      },
      { tipo: "p", texto: "A ordem varia de loja para loja e de região para região, mas esses temas aparecem sempre entre os mais pedidos." },
      { tipo: "h2", texto: "Passo a passo para alugar" },
      {
        tipo: "passos",
        itens: [
          { titulo: "Reserve com antecedência", texto: "De 30 a 60 dias antes. Temas da moda esgotam primeiro." },
          { titulo: "Confira o que vem no kit", texto: "Painel, toalha, boleira, bandejas, enfeites. Peça foto do kit montado." },
          { titulo: "Combine retirada e devolução", texto: "Normalmente retira na véspera e devolve no dia seguinte." },
          { titulo: "Monte com calma", texto: "Separe 1 hora. Painel primeiro, depois a mesa, por último os enfeites." },
          { titulo: "Fotografe ao montar e ao devolver", texto: "Evita discussão sobre peça quebrada ou faltando." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Economize",
        texto: "Alugue o kit e complete só com balões e flores. O resultado parece decoração completa por uma fração do preço.",
      },
      {
        tipo: "faq",
        itens: [
          {
            p: "O que vem num kit pegue e monte?",
            r: "Depende da loja, mas o comum é painel ou arco, toalha, boleira, bandejas, vasos e enfeites do tema. Doces e balões normalmente não estão incluídos.",
          },
          {
            p: "Quanto tempo antes devo alugar?",
            r: "O ideal é de 30 a 60 dias antes. Em datas concorridas, como fins de semana e férias, reserve ainda mais cedo.",
          },
          {
            p: "E se uma peça quebrar?",
            r: "A maioria das lojas cobra a reposição da peça. Por isso vale fotografar tudo na retirada e conferir as regras antes de fechar.",
          },
        ],
      },
    ],
    cta: {
      texto: "Prefere decoração completa, montada por profissionais? Receba orçamentos de decoradores da sua região.",
      botao: "Pedir orçamento de decoração",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "como-escolher-tema-festa-infantil-tendencias-2027",
    imagem: "/blog/como-escolher-tema-festa-infantil-tendencias-2027.webp",
    titulo: "Como escolher o tema da festa infantil (e os temas em alta para 2027)",
    resumo:
      "Passo a passo simples para escolher o tema da festa infantil sem erro e as apostas de temas em alta para 2027, com base nos lançamentos de filmes previstos.",
    emResumo: [
      "Comece perguntando à criança: o tema tem que ser dela.",
      "Confira idade, local e orçamento antes de bater o martelo.",
      "Para 2027, fique de olho em Frozen, Shrek, Toy Story e heróis.",
    ],
    categoria: "Temas de festa",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "🎨", de: "#c77dff", para: "#ff8fab" },
    blocos: [
      { tipo: "h2", texto: "Passo a passo para escolher o tema" },
      {
        tipo: "passos",
        itens: [
          { titulo: "Pergunte à criança", texto: "A partir dos 3 anos ela já tem um personagem favorito. A festa é dela." },
          { titulo: "Pense na idade", texto: "Até 2 anos, temas suaves (Safari, Fazendinha). Depois, personagens e heróis." },
          { titulo: "Combine com o local", texto: "Moana e Fazendinha brilham ao ar livre. Frozen e Princesas, em salão." },
          { titulo: "Cheque o orçamento", texto: "Temas populares têm mais opções de pegue e monte, bolo e lembrancinha." },
          { titulo: "Imagine as fotos", texto: "Escolha uma paleta de 2 ou 3 cores. Fica bonito em tudo, do bolo ao convite." },
          { titulo: "Reserve cedo", texto: "Com o tema decidido, feche decoração e bolo de 1 a 2 meses antes." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Na dúvida entre dois temas?",
        texto: "Use um como tema principal e o outro só no bolo ou nas lembrancinhas. A criança fica feliz e a festa não fica confusa.",
      },
      { tipo: "h2", texto: "Temas em alta para 2027 (nossas apostas)" },
      {
        tipo: "p",
        texto: "Lançamentos de cinema puxam os temas de festa. Com base nos filmes previstos, estas são as nossas apostas:",
      },
      {
        tipo: "temas",
        itens: [
          { nome: "Frozen", emoji: "❄️", cores: ["#a2d2ff", "#ffffff", "#bde0fe"], idade: "3 a 8 anos", dica: "Novo filme previsto para o fim de 2027." },
          { nome: "Shrek", emoji: "🟢", cores: ["#7cb518", "#5c4d3c", "#f2e8cf"], idade: "4 a 10 anos", dica: "Novo filme previsto para 2027. Tema divertido e diferente." },
          { nome: "Toy Story", emoji: "🤠", cores: ["#ffd60a", "#e63946", "#3d7bd9"], idade: "2 a 8 anos", dica: "Novo filme em 2026 deve manter o tema em alta." },
          { nome: "Super-heróis", emoji: "🦸", cores: ["#d62828", "#1d4e89", "#ffd60a"], idade: "3 a 10 anos", dica: "Novos filmes da Marvel mantêm os heróis no topo." },
          { nome: "Stitch", emoji: "💙", cores: ["#3d7bd9", "#9ed0ff", "#ff8fb1"], idade: "3 a 10 anos", dica: "Deve seguir forte por mais um ano." },
          { nome: "Clássicos", emoji: "🦁", cores: ["#c9a227", "#6a994e", "#f2e8cf"], idade: "1 a 6 anos", dica: "Safari, Circo e Fazendinha nunca saem de moda." },
        ],
      },
      { tipo: "p", texto: "Datas de lançamento podem mudar. Atualizamos esta lista ao longo do ano." },
      {
        tipo: "faq",
        itens: [
          {
            p: "Com quantos anos a criança escolhe o tema?",
            r: "Por volta dos 3 anos ela já tem preferências claras. Antes disso, os pais escolhem, e temas suaves como Safari e Fazendinha funcionam muito bem.",
          },
          {
            p: "Quais temas servem para festa de irmãos?",
            r: "Temas amplos como Safari, Circo, Heróis ou um filme com vários personagens, como Toy Story, permitem que cada criança tenha o seu favorito na decoração.",
          },
        ],
      },
    ],
    cta: {
      texto: "Tema escolhido? Encontre decoradores, confeiteiros e animadores para o tema da festa.",
      botao: "Encontrar fornecedores",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "checklist-festa-infantil-passo-a-passo",
    imagem: "/blog/checklist-festa-infantil-passo-a-passo.webp",
    titulo: "Checklist da festa infantil: o que fazer e quando",
    resumo:
      "Checklist simples da festa infantil, do 3º mês antes até o grande dia. Saiba o que resolver em cada etapa para não esquecer nada.",
    emResumo: [
      "3 meses antes: data, convidados, orçamento e local.",
      "1 a 2 meses antes: fornecedores fechados.",
      "Na semana: confirmar tudo e montar o cronograma do dia.",
    ],
    categoria: "Planejamento",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "✅", de: "#2f7a4d", para: "#8bd3a0" },
    blocos: [
      {
        tipo: "p",
        texto: "Festa boa é festa planejada. Siga este passo a passo e chegue no dia sem correria.",
      },
      {
        tipo: "passos",
        itens: [
          { titulo: "3 meses antes", texto: "Defina data, número de convidados, orçamento e o tema com a criança." },
          { titulo: "2 a 3 meses antes", texto: "Reserve o local (salão, buffet ou casa de festas). Datas boas acabam rápido." },
          { titulo: "1 a 2 meses antes", texto: "Feche decoração, bolo, doces, animação, foto e filmagem." },
          { titulo: "1 mês antes", texto: "Envie os convites e peça confirmação de presença." },
          { titulo: "2 semanas antes", texto: "Compre lembrancinhas e itens que faltam. Calcule comida e bebida." },
          { titulo: "1 semana antes", texto: "Confirme horário e endereço com cada fornecedor." },
          { titulo: "Véspera", texto: "Separe a roupa da criança, carregue o celular e deixe pagamentos organizados." },
          { titulo: "No dia", texto: "Chegue cedo, receba os fornecedores e aproveite. O resto já está resolvido." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Não erre na quantidade",
        texto: "Use a calculadora de festa da GetFesta para estimar comida e bebida pelo número de convidados e evitar sobra ou falta.",
      },
      {
        tipo: "faq",
        itens: [
          {
            p: "Com quanto tempo de antecedência devo planejar uma festa infantil?",
            r: "O ideal é começar 3 meses antes. Assim dá tempo de reservar local e fornecedores nas melhores datas.",
          },
          {
            p: "Quando mandar os convites?",
            r: "Cerca de 1 mês antes, pedindo confirmação de presença até 1 semana antes da festa.",
          },
        ],
      },
    ],
    cta: {
      texto: "Resolva os fornecedores de uma vez: publique um pedido e receba orçamentos da sua região, sem custo.",
      botao: "Publicar meu pedido",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "como-pedir-orcamento-festa",
    imagem: "/blog/como-pedir-orcamento-festa.webp",
    titulo: "Como pedir orçamento para festa (e comparar sem cair em cilada)",
    resumo:
      "Passo a passo para pedir orçamentos de buffet, decoração e animação, comparar propostas do jeito certo e fechar com segurança.",
    emResumo: [
      "Mande as mesmas informações para todos os fornecedores.",
      "Compare o que está incluído, não só o preço.",
      "Feche tudo por escrito.",
    ],
    categoria: "Fornecedores",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "📋", de: "#1f2933", para: "#ff6b4a" },
    blocos: [
      { tipo: "h2", texto: "Passo a passo" },
      {
        tipo: "passos",
        itens: [
          { titulo: "Tenha o básico em mãos", texto: "Data, horário, cidade, número de convidados (adultos e crianças) e tipo de festa." },
          { titulo: "Diga o que você precisa", texto: "Buffet, decoração, bolo, animação, foto... Quanto mais claro, mais certo o preço." },
          { titulo: "Peça pelo menos 3 orçamentos", texto: "Com as mesmas informações para todos, fica fácil comparar." },
          { titulo: "Compare o que está incluído", texto: "Horas de serviço, itens, taxa de deslocamento, montagem. Barato demais pode sair caro." },
          { titulo: "Veja avaliações e fotos", texto: "Fotos de festas reais e opiniões de outros clientes dizem muito." },
          { titulo: "Feche por escrito", texto: "Valor, o que está incluso, forma de pagamento e regra de cancelamento." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Na GetFesta é mais fácil",
        texto: "Você publica o pedido uma vez e os fornecedores da sua região entram em contato. Sem custo para quem contrata.",
      },
      {
        tipo: "faq",
        itens: [
          {
            p: "Quantos orçamentos devo pedir?",
            r: "Pelo menos 3 por serviço. Assim você entende o preço médio da sua região e o que cada um oferece.",
          },
          {
            p: "Posso negociar o orçamento?",
            r: "Sim. Datas fora do fim de semana, pacotes com mais de um serviço e fechar com antecedência costumam abrir espaço para desconto.",
          },
        ],
      },
    ],
    cta: {
      texto: "Publique seu pedido em 2 minutos e receba orçamentos de fornecedores da sua região.",
      botao: "Pedir orçamentos grátis",
      href: "/publicar-pedido",
    },
  },
  {
    slug: "por-que-fazer-a-festa-do-seu-filho-e-importante",
    imagem: "/blog/por-que-fazer-a-festa-do-seu-filho-e-importante.webp",
    titulo: "Por que fazer a festa do seu filho é importante?",
    resumo:
      "Mais do que bolo e balões: a festa marca a memória da criança, fortalece laços e celebra uma fase que não volta. Veja por que vale a pena e como fazer sem estourar o orçamento.",
    emResumo: [
      "A criança se sente vista e celebrada.",
      "Fotos e lembranças ficam para a família inteira.",
      "Festa importante não precisa ser festa cara.",
    ],
    categoria: "Festa infantil",
    data: "2026-11-28",
    minutosLeitura: 4,
    capa: { emoji: "🎂", de: "#ff6b4a", para: "#ffb800" },
    blocos: [
      {
        tipo: "p",
        texto:
          "Dá trabalho, tem custo e, quando a criança é pequena, muita gente acha que ela nem vai lembrar. Mas a festa de aniversário vai muito além do dia em si.",
      },
      { tipo: "h2", texto: "4 motivos para celebrar" },
      {
        tipo: "passos",
        itens: [
          { titulo: "A criança se sente importante", texto: "Escolher o tema e contar os dias até a festa já faz parte da alegria." },
          { titulo: "Memórias para a vida", texto: "Mesmo que ela não lembre, as fotos e vídeos contam a história de cada fase." },
          { titulo: "Família e amigos juntos", texto: "Primos, avós e colegas da escola reunidos. A criança aprende a receber." },
          { titulo: "Marcar o crescimento", texto: "Cada aniversário fecha um ciclo: primeiros passos, escola, bicicleta." },
        ],
      },
      {
        tipo: "dica",
        titulo: "Festa importante não precisa ser festa cara",
        texto:
          "O que a criança lembra é da presença das pessoas e da brincadeira. Uma festa menor, bem organizada e no tema que ela escolheu vale mais do que uma festa enorme feita no aperto.",
      },
      { tipo: "h2", texto: "Como fazer sem estourar o orçamento" },
      {
        tipo: "lista",
        itens: [
          "Defina primeiro o número de convidados: ele decide boa parte do custo.",
          "Priorize o que mais importa: animação, bolo, decoração ou espaço.",
          "Peça vários orçamentos e compare.",
          "Contrate com antecedência.",
          "Use a calculadora de festa para não sobrar comida.",
        ],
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
    imagem: "/blog/festa-ou-viagem-como-decidir.webp",
    titulo: "Festa ou viagem? Como decidir sem culpa",
    resumo:
      "Gastar com a festa de aniversário ou levar a família para viajar? Não existe resposta certa, mas existem boas perguntas para decidir.",
    emResumo: [
      "Festa: reunir muita gente querida e celebrar em comunidade.",
      "Viagem: tempo só da família, longe da rotina.",
      "Dá para ter os dois: festa menor + passeio curto.",
    ],
    categoria: "Planejamento",
    data: "2026-11-28",
    minutosLeitura: 3,
    capa: { emoji: "✈️", de: "#3d8bff", para: "#ff6b4a" },
    blocos: [
      {
        tipo: "p",
        texto:
          "É só chegar perto do aniversário que o debate aparece nas redes sociais: \"Com esse dinheiro dava para viajar!\". As duas escolhas podem ser ótimas. O que muda é o objetivo de cada família.",
      },
      { tipo: "h2", texto: "Festa x viagem" },
      {
        tipo: "lista",
        itens: [
          "🎉 Festa: reúne quem você ama, inclusive quem você raramente vê.",
          "🎉 Festa: dá para ajustar o tamanho, de um almoço para 20 a uma festa grande.",
          "✈️ Viagem: tempo de qualidade só com a família.",
          "✈️ Viagem: experiências novas e menos convidados para organizar.",
        ],
      },
      { tipo: "h2", texto: "5 perguntas para decidir" },
      {
        tipo: "passos",
        itens: [
          { titulo: "O que o aniversariante quer?", texto: "Pergunte. Crianças maiores costumam ter opinião bem clara." },
          { titulo: "Para quem é a comemoração?", texto: "Reunir pessoas? Festa. Ficar juntos sem distração? Viagem." },
          { titulo: "É uma data marco?", texto: "1 ano, 15 anos e bodas costumam pedir festa com mais gente." },
          { titulo: "Qual é o orçamento real?", texto: "Some tudo da viagem: transporte, hospedagem e alimentação." },
          { titulo: "Daqui a 10 anos...", texto: "Do que vocês gostariam de lembrar?" },
        ],
      },
      {
        tipo: "dica",
        titulo: "E se der para ter os dois?",
        texto: "Faça uma festa menor e guarde parte do valor para um passeio curto. Não precisa ser tudo ou nada.",
      },
    ],
    cta: {
      texto: "Vai de festa? Compare orçamentos de fornecedores da sua região e faça o dinheiro render.",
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
