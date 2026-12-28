import Link from "next/link";
import { unstable_cache } from "next/cache";
import { Icon } from "@/components/Icon";
import { PlaceholderImg } from "@/components/ui";
import { searchEmpresas } from "@/lib/data/empresas";

// o blog é lido muito mais do que a lista de fornecedores muda: 1 hora de cache
const fornecedoresDaCategoria = unstable_cache(
  async (categoriaSlug: string) => searchEmpresas({ categoriaSlug }),
  ["blog-fornecedores"],
  { revalidate: 3600, tags: ["blog-fornecedores"] }
);

/** Fornecedores reais do site, de uma categoria, dentro do artigo (mesma ordem da busca:
 * perfil confirmado, destaque, nota). Some sozinho se ainda não houver nenhum. */
export default async function FornecedoresBloco({ titulo, categoriaSlug, limite = 6 }: { titulo: string; categoriaSlug: string; limite?: number }) {
  const todas = await fornecedoresDaCategoria(categoriaSlug);
  if (todas.length === 0) return null;
  const empresas = todas.slice(0, limite);

  return (
    <section className="not-prose rounded-2xl border border-border bg-surface-alt/60 p-4 sm:p-5" aria-label={titulo}>
      <h3 className="font-display text-[18px] font-extrabold leading-snug">{titulo}</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {empresas.map((e) => {
          const foto = e.foto_capa ?? e.logo_url;
          return (
          <li key={e.usuario_id}>
            <Link href={`/empresa/${e.slug}`} className="card-hover flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface">
              {foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img loading="lazy" decoding="async" src={foto} alt={e.nome_fantasia} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <PlaceholderImg className="aspect-[4/3] w-full" />
              )}
              <div className="flex flex-1 flex-col gap-1 p-3">
                <span className="text-[13.5px] font-extrabold leading-tight">{e.nome_fantasia}</span>
                {e.cidades.length > 0 && <span className="text-[11.5px] text-muted">{e.cidades.slice(0, 2).join(", ")}</span>}
                <span className="mt-auto pt-1 text-[11.5px] font-semibold text-muted">
                  {e.nota_exibida ? (
                    <span className="inline-flex items-center gap-1">
                      <Icon name="star" filled className="h-3.5 w-3.5 text-gold" /> {Number(e.nota_exibida).toFixed(1)} ({e.total_avaliacoes_exibido})
                    </span>
                  ) : (
                    "Empresa nova na GetFesta"
                  )}
                </span>
              </div>
            </Link>
          </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px]">
        <Link href={`/busca?categoria=${categoriaSlug}`} className="font-bold text-accent-dark underline">
          Ver todos os fornecedores desta categoria →
        </Link>
      </p>
    </section>
  );
}
