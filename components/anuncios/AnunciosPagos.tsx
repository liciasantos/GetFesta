import {
  listAnunciosAtivos,
  registrarVisualizacoesAnuncios,
} from "@/lib/data/anuncios";
import type { LocalAnuncio } from "@/lib/anuncios";
import AnuncioCard from "@/components/anuncios/AnuncioCard";

/** Espaço de anúncios pagos (até 3, na ordem do admin em /admin/anuncios).
 * Some sozinho quando não há anúncio no ar para o local. `colunas` = quantos
 * cabem lado a lado no maior tamanho de tela daquele lugar. */
export default async function AnunciosPagos({
  local,
  className = "",
  colunas = 3,
  secao = false,
}: {
  local: LocalAnuncio;
  className?: string;
  colunas?: 2 | 3;
  /** envolve numa faixa de largura total da home */
  secao?: boolean;
}) {
  const anuncios = await listAnunciosAtivos(local);
  if (anuncios.length === 0) return null;
  await registrarVisualizacoesAnuncios(
    anuncios.map((a) => a.id),
    local,
  );

  const grade =
    anuncios.length === 1
      ? "grid-cols-1"
      : secao && anuncios.length === 2
        ? "lg:grid-cols-2"
        : colunas === 3 && anuncios.length === 3
          ? "sm:grid-cols-2 lg:grid-cols-3"
          : "sm:grid-cols-2";

  const bloco = (
    <aside aria-label="Anúncios" className={className}>
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-muted-2">
        Publicidade
      </p>
      <div className={`grid gap-4 ${grade}`}>
        {anuncios.map((a) => (
          <AnuncioCard
            key={a.id}
            anuncio={a}
            local={local}
            deitado={anuncios.length === 1 || (secao && anuncios.length === 2)}
          />
        ))}
      </div>
    </aside>
  );
  if (!secao) return bloco;
  return (
    <section className="reveal border-b border-border px-6 py-12 sm:py-14">
      <div className="mx-auto max-w-6xl">{bloco}</div>
    </section>
  );
}
