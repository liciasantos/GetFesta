import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTIGOS, formatarDataArtigo, getArtigo } from "@/lib/blog";
import { buttonClass } from "@/components/ui";
import ArtigoCard, { CapaArtigo } from "@/components/blog/ArtigoCard";
import BlocoArtigo from "@/components/blog/BlocoArtigo";
import LeituraMoeda from "@/components/blog/LeituraMoeda";
import CompartilharArtigoButton from "@/components/blog/CompartilharArtigoButton";
import AnunciosPagos from "@/components/anuncios/AnunciosPagos";
import { listAnunciosAtivos } from "@/lib/data/anuncios";
import { SITE_URL } from "@/lib/site-url";

export function generateStaticParams() {
  return ARTIGOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const artigo = getArtigo((await params).slug);
  if (!artigo) return {};
  const title = `${artigo.titulo} | Blog GetFesta`;
  return {
    title,
    description: artigo.resumo,
    alternates: { canonical: `/blog/${artigo.slug}` },
    openGraph: {
      title,
      description: artigo.resumo,
      type: "article",
      publishedTime: artigo.data,
      url: `/blog/${artigo.slug}`,
    },
  };
}

export default async function ArtigoPage({ params }: { params: Promise<{ slug: string }> }) {
  const artigo = getArtigo((await params).slug);
  if (!artigo) notFound();
  // artigos com seção própria de anunciantes (ex.: Natal) mostram as empresas no meio do texto
  const anunciantesNoTexto = artigo.anunciantesNoTexto ? (await listAnunciosAtivos("blog")).length > 0 : false;
  const outros = ARTIGOS.filter((a) => a.slug !== artigo.slug).slice(0, 3);

  // dados estruturados: artigo, trilha (breadcrumb) e perguntas frequentes -
  // ajudam o Google a mostrar o resultado com mais destaque
  const faq = artigo.blocos.flatMap((b) => (b.tipo === "faq" ? b.itens : []));
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: artigo.titulo,
      description: artigo.resumo,
      datePublished: artigo.data,
      dateModified: artigo.data,
      inLanguage: "pt-BR",
      image: `${SITE_URL}/blog/${artigo.slug}/opengraph-image`,
      author: { "@type": "Organization", name: "GetFesta", url: SITE_URL },
      publisher: { "@type": "Organization", name: "GetFesta", logo: { "@type": "ImageObject", url: `${SITE_URL}/icons/icon-512.png` } },
      mainEntityOfPage: `${SITE_URL}/blog/${artigo.slug}`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: artigo.titulo, item: `${SITE_URL}/blog/${artigo.slug}` },
      ],
    },
    ...(faq.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((q) => ({ "@type": "Question", name: q.p, acceptedAnswer: { "@type": "Answer", text: q.r } })),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <LeituraMoeda slug={artigo.slug} />
      <article>
        <nav aria-label="Trilha" className="text-[12.5px] font-semibold text-muted">
          <Link href="/" className="hover:underline">
            Início
          </Link>{" "}
          ›{" "}
          <Link href="/blog" className="font-bold text-accent-dark hover:underline">
            Blog
          </Link>
        </nav>
        <p className="mt-5 text-[12px] font-bold uppercase tracking-wide text-accent-dark">
          {artigo.categoria} · {artigo.minutosLeitura} min de leitura
        </p>
        <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight sm:text-[40px]">{artigo.titulo}</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted sm:text-[17px]">{artigo.resumo}</p>
        <p className="mt-3 text-[12.5px] text-muted-2">
          Equipe GetFesta · <time dateTime={artigo.data}>{formatarDataArtigo(artigo.data)}</time>
        </p>

        <div className="mt-4">
          <CompartilharArtigoButton slug={artigo.slug} titulo={artigo.titulo} />
        </div>

        <div className="mt-7">
          <CapaArtigo artigo={artigo} grande prioridade />
        </div>

        {/* para quem não vai ler tudo */}
        <aside className="mt-7 rounded-2xl border border-accent-soft-2 bg-accent-soft/60 p-5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-accent-dark">⚡ Em 30 segundos</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[15px] font-semibold leading-snug">
            {artigo.emResumo.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="text-ok" aria-hidden="true">
                  ✓
                </span>
                {r}
              </li>
            ))}
          </ul>
        </aside>

        <div className="mt-8 flex flex-col gap-4 text-[16px] leading-[1.75] text-text">
          {artigo.blocos.map((b, i) => (
            <BlocoArtigo key={i} b={b} />
          ))}
        </div>

        {anunciantesNoTexto && (
          <section className="mt-10 rounded-2xl border border-accent-soft-2 bg-accent-soft/40 p-5 sm:p-6" aria-labelledby="anunciantes-artigo">
            <h2 id="anunciantes-artigo" className="font-display text-[20px] font-extrabold">
              {artigo.anunciantesNoTexto}
            </h2>
            <p className="mt-1 text-[14px] text-muted">Empresas parceiras que podem ajudar a deixar o seu Natal ainda mais especial.</p>
            <AnunciosPagos local="blog" colunas={2} className="mt-4" />
          </section>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <p className="text-[14px] font-bold">Gostou? Mande para alguém que vai usar:</p>
          <CompartilharArtigoButton slug={artigo.slug} titulo={artigo.titulo} variant="primary" />
        </div>

        <div className="mt-10 rounded-2xl bg-[#1f2933] p-6 text-white sm:p-8">
          <p className="font-display text-[20px] font-extrabold leading-snug sm:text-[22px]">{artigo.cta.texto}</p>
          <Link href={artigo.cta.href} className={`${buttonClass("primary", "lg")} mt-5`}>
            {artigo.cta.botao}
          </Link>
        </div>
      </article>

      {outros.length > 0 && (
        <section className="mt-12" aria-labelledby="leia-tambem">
          <h2 id="leia-tambem" className="font-display text-[20px] font-extrabold">
            Leia também
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            {outros.map((a) => (
              <ArtigoCard key={a.slug} artigo={a} compacto />
            ))}
          </div>
        </section>
      )}

      {/* anúncios pagos (administrados em /admin/anuncios, local "Blog") */}
      {!anunciantesNoTexto && <AnunciosPagos local="blog" colunas={2} className="mt-12" />}
    </div>
  );
}
