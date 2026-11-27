import { ARTIGOS } from "@/lib/blog";
import { paginaMetadata } from "@/lib/seo";
import ArtigoCard from "@/components/blog/ArtigoCard";

export const metadata = {
  ...paginaMetadata({
    title: "Blog GetFesta — dicas de festa, fornecedores e inspiração",
    description: "Dicas para planejar festas e eventos, escolher fornecedores e economizar sem perder o brilho.",
  }),
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <span className="section-kicker">Blog GetFesta</span>
      <h1 className="mt-3 font-display text-[30px] font-extrabold sm:text-[38px]">Dicas para a sua festa</h1>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
        Planejamento, fornecedores, ideias e as dúvidas que todo mundo tem na hora de organizar uma comemoração.
      </p>
      <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ARTIGOS.map((a) => (
          <ArtigoCard key={a.slug} artigo={a} />
        ))}
      </div>
    </div>
  );
}
