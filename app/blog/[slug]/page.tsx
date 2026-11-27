import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTIGOS, formatarDataArtigo, getArtigo } from "@/lib/blog";
import { paginaMetadata } from "@/lib/seo";
import { buttonClass } from "@/components/ui";
import ArtigoCard, { CapaArtigo } from "@/components/blog/ArtigoCard";
import { SITE_URL } from "@/lib/site-url";

export function generateStaticParams() {
  return ARTIGOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const artigo = getArtigo((await params).slug);
  if (!artigo) return {};
  return {
    ...paginaMetadata({ title: `${artigo.titulo} | Blog GetFesta`, description: artigo.resumo }),
    alternates: { canonical: `/blog/${artigo.slug}` },
  };
}

export default async function ArtigoPage({ params }: { params: Promise<{ slug: string }> }) {
  const artigo = getArtigo((await params).slug);
  if (!artigo) notFound();
  const outros = ARTIGOS.filter((a) => a.slug !== artigo.slug).slice(0, 2);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: artigo.titulo,
    description: artigo.resumo,
    datePublished: artigo.data,
    author: { "@type": "Organization", name: "GetFesta" },
    publisher: { "@type": "Organization", name: "GetFesta" },
    mainEntityOfPage: `${SITE_URL}/blog/${artigo.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/blog" className="text-[12.5px] font-bold text-accent-dark underline">
        ← Blog GetFesta
      </Link>
      <p className="mt-5 text-[12px] font-bold uppercase tracking-wide text-accent-dark">
        {artigo.categoria} · {artigo.minutosLeitura} min de leitura
      </p>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight sm:text-[40px]">{artigo.titulo}</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-muted sm:text-[17px]">{artigo.resumo}</p>
      <p className="mt-3 text-[12.5px] text-muted-2">Equipe GetFesta · {formatarDataArtigo(artigo.data)}</p>

      <div className="mt-7">
        <CapaArtigo artigo={artigo} grande />
      </div>

      <div className="mt-8 flex flex-col gap-4 text-[16px] leading-[1.75] text-text">
        {artigo.blocos.map((b, i) => {
          if (b.tipo === "h2")
            return (
              <h2 key={i} className="mt-4 font-display text-[22px] font-extrabold leading-snug sm:text-[24px]">
                {b.texto}
              </h2>
            );
          if (b.tipo === "lista")
            return (
              <ul key={i} className="flex flex-col gap-2 pl-1">
                {b.itens.map((it) => (
                  <li key={it} className="flex gap-2.5">
                    <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            );
          if (b.tipo === "dica")
            return (
              <aside key={i} className="rounded-2xl border border-note-border bg-note-bg p-5">
                <p className="font-display text-[16px] font-extrabold text-note-text">💡 {b.titulo}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-note-text">{b.texto}</p>
              </aside>
            );
          return <p key={i}>{b.texto}</p>;
        })}
      </div>

      <div className="mt-10 rounded-2xl bg-[#1f2933] p-6 text-white sm:p-8">
        <p className="font-display text-[20px] font-extrabold leading-snug sm:text-[22px]">{artigo.cta.texto}</p>
        <Link href={artigo.cta.href} className={`${buttonClass("primary", "lg")} mt-5`}>
          {artigo.cta.botao}
        </Link>
      </div>

      {outros.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-[20px] font-extrabold">Leia também</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {outros.map((a) => (
              <ArtigoCard key={a.slug} artigo={a} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
