import Image from "next/image";
import Link from "next/link";
import { formatarDataArtigo, type Artigo } from "@/lib/blog";

/** Capa do artigo: foto leve (WebP em public/blog) quando existe; senão a capa
 * ilustrada (gradiente + emoji). A foto passa por next/image (srcset responsivo). */
export function CapaArtigo({ artigo, grande = false, prioridade = false }: { artigo: Artigo; grande?: boolean; prioridade?: boolean }) {
  const proporcao = grande ? "aspect-[21/9] rounded-2xl" : "aspect-[16/9]";
  if (artigo.imagem) {
    return (
      <div className={`relative overflow-hidden bg-surface-alt ${proporcao}`}>
        <Image
          src={artigo.imagem}
          alt={artigo.titulo}
          fill
          priority={prioridade}
          sizes={grande ? "(min-width: 768px) 768px, 100vw" : "(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${proporcao}`}
      style={{ background: `linear-gradient(135deg, ${artigo.capa.de}, ${artigo.capa.para})` }}
      aria-hidden="true"
    >
      <span className="absolute -left-6 -top-6 h-28 w-28 rounded-full bg-white/15" />
      <span className="absolute -bottom-10 -right-4 h-36 w-36 rounded-full bg-white/10" />
      <span className={grande ? "text-[84px] sm:text-[110px]" : "text-[64px]"}>{artigo.capa.emoji}</span>
    </div>
  );
}

export default function ArtigoCard({ artigo, compacto = false }: { artigo: Artigo; compacto?: boolean }) {
  return (
    <Link
      href={`/blog/${artigo.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-shadow hover:shadow-lg"
    >
      <CapaArtigo artigo={artigo} />
      <div className={`flex flex-1 flex-col ${compacto ? "p-4" : "p-5"}`}>
        <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent-dark">
          {artigo.categoria} · {artigo.minutosLeitura} min de leitura
        </p>
        <h3
          className={`mt-2 font-display font-extrabold leading-snug group-hover:text-accent-dark ${compacto ? "text-[16px]" : "text-[19px]"}`}
        >
          {artigo.titulo}
        </h3>
        {!compacto && <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-muted">{artigo.resumo}</p>}
        <p className="mt-auto pt-4 text-[12.5px] text-muted-2">{formatarDataArtigo(artigo.data)}</p>
      </div>
    </Link>
  );
}
