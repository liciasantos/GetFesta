import Link from "next/link";
import RevealObserver from "@/components/RevealObserver";
import { Icon } from "@/components/Icon";
import { headers } from "next/headers";
import { listCategorias, listCidades } from "@/lib/data/geo";
import { getEmpresasDestaque } from "@/lib/data/empresas";
import { listPedidosFeed } from "@/lib/data/pedidos";
import {
  listBannersAtivos,
  listHeroBannersAtivos,
  registrarVisualizacoesBannerCategoria,
  registrarVisualizacoesBannerHero,
} from "@/lib/data/banners";
import { listPlanosEmpresa } from "@/lib/data/painel";
import { getRegiaoAtual } from "@/lib/actions/regiao";
import { listProdutosDestaque } from "@/lib/data/produtos-afiliados";
import ProdutoCard from "@/components/produtos/ProdutoCard";
import {
  getConfiguracoesSite,
  CONFIG_COMO_FUNCIONA_BG,
  CONFIG_CTA_FORNECEDOR_BG,
  CONFIG_CTA_FORNECEDOR_COR,
} from "@/lib/data/config";
import { getSession } from "@/lib/auth";
import { hexToRgba } from "@/lib/color";
import { PLANOS_BENEFICIOS, ROTULO_PROMOCAO, SELO_PLANO_DESTAQUE, beneficiosDeRecursos, ehNovidade, formatPrecoPlano, precoCheioDoPlano } from "@/lib/planos-beneficios";
import { Badge, PlaceholderImg, buttonClass } from "@/components/ui";
import Hero from "@/components/HeroBannerCarousel";
import HeroCinema from "@/components/home/HeroCinema";
import ComoFunciona from "@/components/home/ComoFunciona";
import FaixaNumeros from "@/components/home/FaixaNumeros";
import { getNumerosSite } from "@/lib/data/numeros";
import { listRanking } from "@/lib/data/ranking";
import Image from "next/image";
import BgImage from "@/components/BgImage";
import MiniPedidoForm from "@/components/MiniPedidoForm";
import PedidosCarousel from "@/components/PedidosCarousel";
import DestaquesGrid from "@/components/DestaquesGrid";
import HelpIcon from "@/components/HelpIcon";
import AnunciosPagos from "@/components/anuncios/AnunciosPagos";
import AppBanner from "@/components/app/AppBanner";
import ArtigoCard from "@/components/blog/ArtigoCard";
import { ARTIGOS } from "@/lib/blog";
import { getPermutaConfig } from "@/lib/data/permuta";
import { beneficioPermutaDoPlano } from "@/lib/permuta/regras";

export const dynamic = "force-dynamic";

// categorias que têm cartão com foto na home; as outras viram chips logo abaixo
const CATEGORIAS_COM_FOTO = ["buffet", "decoracao", "animacao", "decoracao_pegue_monte", "assessoria_cerimonial"];

export default async function HomePage() {
  // geolocalizacao por IP, injetada automaticamente pela Vercel em producao
  // (nao existe em dev local - listHeroBannersAtivos trata null como "sem
  // deteccao", cai pro fallback de RJ/global).
  const regiaoVisitante = (await headers()).get("x-vercel-ip-country-region");
  // escolhida pelo usuário no filtro de região da barra utilitária -
  // diferente de regiaoVisitante (geolocalização por IP, só pro banner hero).
  const regiaoEscolhida = await getRegiaoAtual();

  const [categorias, cidades, empresasDestaque, pedidos, banners, heroBanners, config, session, planosEmpresa, produtosDestaque, permuta, numeros, topRanking] =
    await Promise.all([
      listCategorias(),
      listCidades(),
      getEmpresasDestaque(4, regiaoEscolhida ?? undefined),
      listPedidosFeed({ limit: 15 }),
      listBannersAtivos(),
      listHeroBannersAtivos(regiaoVisitante),
      getConfiguracoesSite(),
      getSession(),
      listPlanosEmpresa(),
      listProdutosDestaque(8),
      getPermutaConfig(),
      getNumerosSite(),
      listRanking({ limite: 3 }),
    ]);

  // registra 1 visualização por empresa anunciante presente nessa carga da
  // home - depois do Promise.all acima porque precisa da lista já resolvida.
  // (tentei mover isso pra rodar via after() fora do caminho bloqueante, mas
  // causou esgotamento de conexões no Neon em produção - revertido.)
  await Promise.all([registrarVisualizacoesBannerCategoria(banners), registrarVisualizacoesBannerHero(heroBanners)]);

  const empresaLogada = session?.tipo === "empresa";

  return (
    <div>
      {/* HERO — slide da marca + anúncios pagos (administrados em /admin/hero) */}
      <Hero banners={heroBanners} marca={<HeroCinema />} />

      {/* BOX "SEM CUSTO PRA QUEM CONTRATA" — sobrepõe a base do banner, como um
          card flutuante (negative margin puxa pra cima do hero). O seletor de
          jornada entra como primeiro bloco dentro desse mesmo card, pra
          aparecer logo no inicio sem quebrar o efeito de sobreposicao com o
          Hero (que depende de nao ter nada entre os dois na DOM). */}
      <section className="relative z-10 px-6">
        <div className="mx-auto -mt-20 max-w-6xl rounded-2xl border border-border bg-surface p-6 shadow-card-hover sm:-mt-28 sm:p-8">
          <div className="border-b border-border pb-6">
            <span className="section-kicker">Comece por aqui</span>
            <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">Qual é a sua jornada na GetFesta?</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <JourneyCard
                href="#publicar-pedido"
                titulo="Estou organizando uma festa"
                texto="Publique o que você precisa e receba propostas no WhatsApp — sem custo."
                cta="Publicar meu pedido"
              />
              <JourneyCard
                href="/empresas"
                titulo="Sou uma empresa"
                texto="Receba pedidos de clientes da sua região e contrate profissionais freelance."
                cta="Saiba mais"
              />
              <JourneyCard
                href="/profissionais"
                titulo="Sou profissional"
                texto="Monte seu catálogo, gerencie sua agenda e apareça pras empresas certas."
                cta="Saiba mais"
              />
            </div>
          </div>

          <div
            id="publicar-pedido"
            className="mt-6 flex flex-col gap-5 scroll-mt-24 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
          >
            <div className="lg:max-w-[280px] lg:shrink-0">
              <span className="section-kicker">Sem custo pra quem contrata</span>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
                Conte o que você <span className="text-accent">precisa</span>.
              </h2>
            </div>
            <div className="lg:flex-1">
              <MiniPedidoForm cidades={cidades} estadoPreferido={regiaoEscolhida} />
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIAS COM FOTO */}
      <section className="reveal px-6 pt-14 sm:pt-16">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">Pelo que você procura</span>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold sm:text-[26px]">Tudo pra sua festa em um só lugar</h2>
            <Link href="/busca" className="text-[13px] font-bold text-accent-dark hover:underline">
              Ver todas →
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
            {[
              { nome: "Buffet", href: "/busca?categoria=buffet", img: "buffet" },
              { nome: "Decoração", href: "/busca?categoria=decoracao", img: "decoracao" },
              { nome: "Animação", href: "/busca?categoria=animacao", img: "animacao" },
              { nome: "Pegue e monte", href: "/busca?categoria=decoracao_pegue_monte", img: "locacao" },
              { nome: "Cerimonial", href: "/busca?categoria=assessoria_cerimonial", img: "casamento" },
              { nome: "Ver todas", href: "/busca", img: "geral" },
            ].map((c) => (
              <Link
                key={c.nome}
                href={c.href}
                className="tile-foto group relative aspect-[4/5] overflow-hidden rounded-2xl bg-text shadow-card"
              >
                <Image src={`/temas/${c.img}.webp`} alt="" fill sizes="(min-width:1024px) 16vw, (min-width:768px) 33vw, 50vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-3.5 text-[14px] font-extrabold text-white sm:p-4">{c.nome}</span>
              </Link>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12px] font-bold uppercase tracking-wide text-muted-2">Mais categorias</span>
            {categorias
              .filter((c) => !CATEGORIAS_COM_FOTO.includes(c.slug))
              .map((cat) => (
                <Link
                  key={cat.id}
                  href={`/busca?categoria=${cat.slug}`}
                  className="rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors hover:border-accent hover:text-accent-dark"
                >
                  {cat.nome}
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* PEDIDOS FEED — carrossel */}
      <section className="reveal border-b border-border px-6 pb-16 pt-[58px] sm:pb-20 sm:pt-[72px]">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">01 — Pedidos</span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Pedidos publicados agora</h2>
          <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">Visível para qualquer visitante — sem nome, sem contato.</p>
          <div className="mt-9">
            <PedidosCarousel pedidos={pedidos} />
          </div>
          <div className="mt-2 text-center">
            <Link href="/pedidos" className={buttonClass("secondary")}>
              Ver mais pedidos
            </Link>
          </div>
        </div>
      </section>

      {/* ANÚNCIOS PAGOS — serviços de parceiros (não fornecedores), com tarja
          "Anúncio pago". Administrado em /admin/anuncios; some se não houver. */}
      <AnunciosPagos local="home" secao />

      {/* COMO FUNCIONA — 3 passos com ícone grande, foto com profundidade */}
      <ComoFunciona fundo={config[CONFIG_COMO_FUNCIONA_BG]} />

      {/* NÚMEROS REAIS DA PLATAFORMA (aparece quando já há fornecedores e pedidos) */}
      {numeros.empresas > 0 && numeros.profissionais > 0 && <FaixaNumeros numeros={numeros} />}

      {/* DESTAQUES DA SEMANA */}
      {banners.length > 0 && (
        <section className="reveal border-b border-border bg-surface-alt/60 px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <span className="section-kicker">03 — Destaques da semana</span>
            {/* antes o kicker e um segundo título repetiam "Destaques da semana" */}
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-extrabold sm:text-[26px]">Fornecedores em destaque</h2>
              <Badge tone="ad">Anúncio</Badge>
            </div>
            <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">
              Selecionados por categoria — toque e fale direto pelo WhatsApp.
            </p>
            <div className="mt-9">
              <DestaquesGrid banners={banners} />
            </div>
          </div>
        </section>
      )}

      {/* EMPRESAS EM DESTAQUE */}
      <section className="reveal border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">{banners.length > 0 ? "04" : "03"} — Fornecedores</span>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold sm:text-[26px]">Empresas em destaque na sua região</h2>
            <Link href="/busca" className="text-[13px] font-bold text-accent-dark hover:underline">
              Ver todas →
            </Link>
          </div>
          <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">
            Sem login: nome, categoria, cidade e nota. Instagram e telefone só depois de login e interesse aceito.
          </p>
          <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-4">
            {empresasDestaque.map((e) => (
              <Link
                key={e.usuario_id}
                href={`/empresa/${e.slug}`}
                className="card-hover overflow-hidden rounded-2xl border border-border bg-surface"
              >
                {e.foto_capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={e.foto_capa} alt={e.nome_fantasia} className="aspect-square w-full object-cover" />
                ) : (
                  <PlaceholderImg className="aspect-square w-full" />
                )}
                <div className="p-3.5">
                  <div className="text-[13.5px] font-bold">{e.nome_fantasia}</div>
                  <div className="mt-0.5 text-[11.5px] text-muted">
                    {e.categorias[0] ?? "Fornecedor"} · {e.cidades[0] ?? ""}
                  </div>
                  <div className="mt-1 text-[11.5px] font-semibold text-accent-dark">
                    {e.nota_exibida ? <span className="inline-flex items-center gap-1"><Icon name="star" filled className="h-3.5 w-3.5 text-gold" /> {Number(e.nota_exibida).toFixed(1)} ({e.total_avaliacoes_exibido})</span> : "Empresa nova"}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {e.aprovada_para_destaque && <Badge tone="ad">Destaque</Badge>}
                    {e.selo_verificado && <Badge tone="ok">Selo verificado</Badge>}
                    {e.nota_fonte === "google" && <Badge tone="muted">Nota no Google</Badge>}
                    {!e.perfil_reivindicado && <Badge tone="warn">Perfil não confirmado</Badge>}
                  </div>
                </div>
              </Link>
            ))}
            {empresasDestaque.length === 0 && (
              <p className="col-span-full text-sm text-muted">Nenhuma empresa cadastrada por aqui ainda.</p>
            )}
          </div>
        </div>
      </section>

      {/* APP — instalar no celular + notificações (some dentro do app instalado) */}
      <section className="reveal border-b border-border px-6 py-12 sm:py-14 [@media(display-mode:standalone)]:hidden">
        <div className="mx-auto max-w-6xl">
          <AppBanner />
        </div>
      </section>

      {/* RANKING — top 3 do Brasil (aparece quando já há empresas pontuadas) */}
      {topRanking.length > 0 && (
        <section className="reveal border-b border-border bg-[#1f2933] px-6 py-16 text-white sm:py-20">
          <div className="mx-auto max-w-6xl">
            <span className="section-kicker !text-[#ffb08f]">Ranking GetFesta</span>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-extrabold sm:text-[26px]">Os fornecedores mais bem avaliados do Brasil</h2>
              <Link href="/ranking" className="text-[13px] font-bold text-white/80 hover:text-white hover:underline">
                Ver ranking completo →
              </Link>
            </div>
            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {topRanking.map((e) => (
                <li key={e.empresaId}>
                  <Link
                    href={`/empresa/${e.slug}`}
                    className="flex h-full items-center gap-4 rounded-2xl border border-white/15 bg-white/5 p-5 transition-colors hover:bg-white/10"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f5c542] font-display text-lg font-extrabold text-[#5a4300]">
                      {e.posicao}º
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-extrabold">{e.nome}</span>
                      <span className="block text-[12.5px] text-white/65">
                        {e.pontuacao.total.toFixed(1)} pontos{e.estados[0] ? ` · ${e.estados[0]}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* PLANOS PARA FORNECEDORES */}
      <section className="reveal border-b border-border bg-surface-alt/60 px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">{banners.length > 0 ? "05" : "04"} — Planos para fornecedores</span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Comece grátis, cresça no seu ritmo</h2>
          <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">
            Sem contrato de fidelidade — mude de plano quando quiser, direto no seu painel.
          </p>

          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PLANOS_BENEFICIOS.map((p) => {
              const planoDb = planosEmpresa.find((pe) => pe.nome === p.nome);
              const gratis = !planoDb || Number(planoDb.valor_mensal) === 0;
              // logada como empresa: troca de plano acontece no painel, nao faz
              // sentido mandar pro cadastro de novo. Deslogada/outro tipo de
              // conta: plano gratis segue direto pro cadastro; plano pago passa
              // primeiro por uma tela de resumo da contratação, já que quem
              // clicou aqui tem certeza que quer contratar (ver /contratar/empresa).
              const href = empresaLogada
                ? planoDb
                  ? `/painel?plano=${planoDb.id}`
                  : "/painel"
                : gratis || !planoDb
                  ? "/cadastro/empresa"
                  : `/contratar/empresa?plano=${planoDb.id}`;
              return (
              <div
                key={p.nome}
                className={`relative rounded-2xl border p-6 ${
                  p.destaque ? "border-accent bg-surface shadow-card-hover" : "border-border bg-surface"
                }`}
              >
                {p.destaque && (
                  <span className="absolute -top-3 left-6">
                    <Badge tone="ad">{SELO_PLANO_DESTAQUE}</Badge>
                  </span>
                )}
                <h3 className="text-[15px] font-bold">{p.nome}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  {planoDb && precoCheioDoPlano(p.nome, Number(planoDb.valor_mensal)) && (
                    <span className="mr-1 text-[15px] font-semibold text-muted line-through" aria-label="Preço de lista">
                      {formatPrecoPlano(precoCheioDoPlano(p.nome, Number(planoDb.valor_mensal))!)}
                    </span>
                    )}
                  <span className="font-display text-3xl font-extrabold">
                    {formatPrecoPlano(planoDb ? Number(planoDb.valor_mensal) : 0)}
                  </span>
                  {!gratis && <span className="text-[12px] text-muted">/mês</span>}
                </div>
                {planoDb && precoCheioDoPlano(p.nome, Number(planoDb.valor_mensal)) && (
                  <p className="mt-1"><span className="rounded-full bg-gold-soft px-2 py-0.5 text-[10.5px] font-bold uppercase text-[#8a6300]">{ROTULO_PROMOCAO}</span></p>
                )}
                <ul className="mt-5 flex flex-col gap-2.5 text-[12.5px] leading-relaxed">
                  {[...p.beneficios, beneficioPermutaDoPlano(p.nome, permuta), ...beneficiosDeRecursos(p.nome)].filter((b): b is string => !!b).map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-0.5 text-ok">✓</span>
                      <span>
                        {b}
                        {ehNovidade(b) && (
                          <span className="ml-1.5 rounded-full bg-gold-soft px-1.5 py-0.5 align-middle text-[9.5px] font-bold uppercase text-[#8a6300]">Novo</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={href}
                  className={`mt-6 block w-full rounded-lg py-2.5 text-center text-[13px] font-bold ${
                    p.destaque
                      ? "bg-accent-strong text-white hover:bg-accent-dark"
                      : "border border-border-strong text-text hover:bg-surface-alt"
                  }`}
                >
                  Contratar {p.nome}
                </Link>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRECISA DE AJUDA — atalhos rapidos pros 3 perfis, cada um com uma
          descricao curta e os links mais uteis (mesmos links do rodape,
          organizados aqui de um jeito mais visual/facil de escanear). */}
      <section className="reveal border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <span className="section-kicker justify-center">{banners.length > 0 ? "06" : "05"} — Precisa de ajuda?</span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Encontre o caminho certo pra você</h2>

          <div className="mt-9 grid grid-cols-1 gap-5 text-left sm:grid-cols-3">
            <HelpColumn
              icon="cliente"
              titulo="Sou cliente"
              texto="Está organizando uma festa e precisa de fornecedores de confiança?"
              links={[
                { label: "Como funciona, em 1 minuto", href: "/clientes#como-funciona" },
                { label: "Buscar fornecedores", href: "/busca" },
                { label: "Publicar pedido grátis", href: "/publicar-pedido" },
              ]}
            />
            <HelpColumn
              icon="empresa"
              titulo="Sou empresa"
              texto="Ofereça seus serviços e receba pedidos qualificados de clientes da sua região."
              links={[
                { label: "Saiba mais", href: "/empresas" },
                { label: "Cadastrar minha empresa", href: "/cadastro/empresa" },
                { label: "Entrar no painel", href: "/entrar?tipo=empresa" },
              ]}
            />
            <HelpColumn
              icon="profissional"
              titulo="Sou profissional"
              texto="Ofereça seu talento pontual pra eventos e organize sua agenda num só lugar."
              links={[
                { label: "Saiba mais", href: "/profissionais" },
                { label: "Criar catálogo profissional", href: "/cadastro/profissional" },
                { label: "Entrar", href: "/entrar?tipo=profissional" },
              ]}
            />
          </div>
        </div>
      </section>

      {/* PRODUTOS PARA SUA FESTA — mais vendidos/procurados (curadoria manual
          via "destaque" no admin, ver /admin/produtos-afiliados e
          lib/data/produtos-afiliados.ts:listProdutosDestaque). Mesmo que a
          seção "Mais procurados" de /produtos, só que recortada aqui na home
          pra puxar tráfego pra vitrine de afiliado. */}
      {produtosDestaque.length > 0 && (
        <section className="reveal border-b border-border bg-surface-alt/60 px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <span className="section-kicker">{banners.length > 0 ? "08" : "07"} — Produtos para sua festa</span>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-extrabold sm:text-[26px]">Mais vendidos e procurados</h2>
              <Link href="/produtos" className="text-[13px] font-bold text-accent-dark hover:underline">
                Ver todos →
              </Link>
            </div>
            <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">
              Fantasias e acessórios selecionados — compre com segurança direto no Mercado Livre.
            </p>
            <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {produtosDestaque.map((p) => (
                <ProdutoCard key={p.id} produto={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BLOG — dicas de festa (artigos em lib/blog.ts) */}
      <section className="reveal border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">
            {String((banners.length > 0 ? 8 : 7) + (produtosDestaque.length > 0 ? 1 : 0)).padStart(2, "0")} — Blog
          </span>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold sm:text-[26px]">Dicas para a sua festa</h2>
            <Link href="/blog" className="text-[13px] font-bold text-accent-dark hover:underline">
              Ver todos os artigos →
            </Link>
          </div>
          <p className="mt-1.5 max-w-lg text-[13.5px] text-muted">
            Planejamento, fornecedores e as dúvidas que todo mundo tem na hora de comemorar.
          </p>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ARTIGOS.slice(0, 3).map((a) => (
              <ArtigoCard key={a.slug} artigo={a} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA FORNECEDOR — full banner de fundo por trás do box (nao mais dentro
          dele), afastado da seção de planos com uma margem extra pra respirar. */}
      <section className="reveal relative mt-11 overflow-hidden border-b border-border px-6 py-16 sm:py-20">
        <BgImage src={config[CONFIG_CTA_FORNECEDOR_BG]} className="object-cover" sizes="100vw" />
        <div className="absolute inset-0" style={{ backgroundColor: hexToRgba(config[CONFIG_CTA_FORNECEDOR_COR], 0.8) }} />

        <div className="relative mx-auto max-w-6xl">
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-text px-8 py-10 text-center sm:flex-row sm:text-left">
            <div>
              <h3 className="text-lg font-extrabold text-white">Você é fornecedor de festas?</h3>
              <p className="mt-1.5 max-w-md text-[13px] text-white/70">
                Receba pedidos de clientes da sua região — cadastro gratuito, comece no plano Grátis agora mesmo.
              </p>
            </div>
            <Link href={empresaLogada ? "/painel" : "/cadastro/empresa"} className={`${buttonClass("primary", "lg")} shrink-0`}>
              {empresaLogada ? "Ir para o meu painel →" : "Quero receber pedidos de festa →"}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function HelpColumn({
  icon,
  titulo,
  texto,
  links,
}: {
  icon: "cliente" | "empresa" | "profissional";
  titulo: string;
  texto: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <HelpIcon slug={icon} className="h-10 w-10" />
      <h3 className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-2">{titulo}</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{texto}</p>
      <ul className="mt-4 flex flex-col gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-[13px] font-bold text-accent-dark hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <RevealObserver />
    </div>
  );
}

function JourneyCard({
  href,
  titulo,
  texto,
  cta,
}: {
  href: string;
  titulo: string;
  texto: string;
  cta: string;
}) {
  return (
    <Link
      href={href}
      className="card-hover flex flex-col gap-2 rounded-xl border border-border bg-surface-alt p-4 hover:border-accent-soft-2 hover:bg-accent-soft"
    >
      <span className="text-[14px] font-bold">{titulo}</span>
      <p className="text-[12px] leading-relaxed text-muted">{texto}</p>
      <span className="mt-1 text-[12px] font-bold text-accent-dark">{cta} →</span>
    </Link>
  );
}
