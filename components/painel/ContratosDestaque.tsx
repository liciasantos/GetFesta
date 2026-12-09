import Link from "next/link";

/** Destaque dos Contratos no painel da empresa: recurso novo, com cor própria
 * (verde-petróleo) pra não se confundir com os cartões de plano e permuta. */
export default function ContratosDestaque({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/painel/contratos"
      className={`group relative block overflow-hidden rounded-xl p-4 text-white shadow-[0_14px_30px_-20px_rgba(8,60,60,.8)] transition-transform active:scale-[0.99] ${className}`}
      style={{ background: "linear-gradient(135deg,#0b3d3f 0%,#116466 60%,#1b8a7a 100%)" }}
    >
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
      <span className="inline-flex items-center rounded-full bg-[#ffd75e] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#3b2a00]">
        Novidade
      </span>
      <span className="mt-2 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
            <path d="M6 3h8l4 4v14H6V3Z" />
            <path d="M14 3v4h4M9 13h6M9 17h4" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block text-[16px] font-extrabold leading-tight">Contratos com a sua logo</span>
          <span className="mt-1 block text-[12.5px] leading-snug text-white/85">
            Monte, edite e baixe em PDF contratos de buffet, decoração, personagem vivo e mais. Prontos para enviar ao cliente.
          </span>
        </span>
      </span>
      <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-[13px] font-extrabold text-[#0b3d3f] group-hover:bg-white/90">
        Criar meu contrato <span aria-hidden>→</span>
      </span>
    </Link>
  );
}
