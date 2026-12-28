import type { Bloco, Tema } from "@/lib/blog";
import FornecedoresBloco from "@/components/blog/FornecedoresBloco";

function CartaoTema({ tema, n }: { tema: Tema; n?: number }) {
  return (
    <li className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <div
        className="relative flex h-24 items-center justify-center"
        style={{ background: `linear-gradient(135deg, ${tema.cores[0]}, ${tema.cores[1]})` }}
        aria-hidden="true"
      >
        <span className="text-[44px] drop-shadow-sm">{tema.emoji}</span>
        {n !== undefined && (
          <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white font-display text-[15px] font-extrabold text-text shadow">
            {n}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="font-display text-[17px] font-extrabold leading-snug">{tema.nome}</h3>
        <div className="flex items-center gap-2">
          <span className="flex gap-1" aria-label="Paleta de cores sugerida">
            {tema.cores.map((c) => (
              <span key={c} className="h-4 w-4 rounded-full border border-black/10" style={{ background: c }} />
            ))}
          </span>
          <span className="text-[12px] font-semibold text-muted">{tema.idade}</span>
        </div>
        <p className="text-[14px] leading-relaxed text-muted">{tema.dica}</p>
      </div>
    </li>
  );
}

/** Um bloco do corpo do artigo (ver lib/blog.ts). */
export default function BlocoArtigo({ b }: { b: Bloco }) {
  switch (b.tipo) {
    case "h2":
      return <h2 className="mt-4 font-display text-[22px] font-extrabold leading-snug sm:text-[24px]">{b.texto}</h2>;
    case "lista":
      return (
        <ul className="flex flex-col gap-2 pl-1">
          {b.itens.map((it) => (
            <li key={it} className="flex gap-2.5">
              <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      );
    case "dica":
      return (
        <aside className="rounded-2xl border border-note-border bg-note-bg p-5">
          <p className="font-display text-[16px] font-extrabold text-note-text">💡 {b.titulo}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-note-text">{b.texto}</p>
        </aside>
      );
    case "passos":
      return (
        <ol className="flex flex-col gap-2.5">
          {b.itens.map((p, i) => (
            <li key={p.titulo} className="flex gap-3.5 rounded-2xl border border-border bg-surface p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-[16px] font-extrabold text-accent-dark">
                {i + 1}
              </span>
              <div>
                <h3 className="font-display text-[16.5px] font-extrabold leading-snug">{p.titulo}</h3>
                <p className="mt-0.5 text-[14.5px] leading-relaxed text-muted">{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case "temas":
      return (
        <ul className="grid gap-3 sm:grid-cols-2">
          {b.itens.map((t, i) => (
            <CartaoTema key={t.nome} tema={t} n={b.numerado ? i + 1 : undefined} />
          ))}
        </ul>
      );
    case "fornecedores":
      return <FornecedoresBloco titulo={b.titulo} categoriaSlug={b.categoriaSlug} limite={b.limite} />;
    case "faq":
      return (
        <section aria-labelledby="faq-titulo" className="mt-4">
          <h2 id="faq-titulo" className="font-display text-[22px] font-extrabold sm:text-[24px]">
            Perguntas frequentes
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {b.itens.map((q) => (
              <details key={q.p} className="group rounded-xl border border-border bg-surface px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
                  {q.p}
                  <span className="shrink-0 text-[18px] text-muted transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{q.r}</p>
              </details>
            ))}
          </div>
        </section>
      );
    default:
      return <p>{b.texto}</p>;
  }
}
