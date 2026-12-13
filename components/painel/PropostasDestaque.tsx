import Link from "next/link";

/** Atalho das Propostas no painel da empresa (orçamento editável em PDF). */
export default function PropostasDestaque({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/painel/propostas"
      className={`group flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 transition-colors hover:bg-surface-alt active:scale-[0.99] ${className}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
          <path d="M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2V4Z" />
          <path d="M9 9h6M9 13h4" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[14px] font-extrabold leading-tight">
          Propostas para clientes
          <span className="rounded-full bg-[#ffd75e] px-1.5 py-px text-[9.5px] font-extrabold uppercase tracking-wide text-[#3b2a00]">Novo</span>
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">Monte o orçamento com a sua logo e envie em PDF pelo WhatsApp.</span>
      </span>
      <span aria-hidden className="text-accent-dark">→</span>
    </Link>
  );
}
