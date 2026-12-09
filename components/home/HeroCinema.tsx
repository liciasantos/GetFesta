import Link from "next/link";
import BgImage from "@/components/BgImage";

const CONFIANCA = ["Sem custo pra quem contrata", "Contato direto no WhatsApp", "Fornecedores da sua cidade", "Avaliações de clientes reais"];

/** Slide da marca no hero da home (components/HeroBannerCarousel.tsx): cena de
 * festa com luz de fim de tarde, título grande e dois caminhos. Só
 * transform/opacity animam (ver .hero-* em globals.css) e quem pediu
 * "reduzir movimento" vê tudo parado. */
export default function HeroCinema() {
  return (
    <>
      <div className="parallax-topo absolute inset-x-0 bottom-0 -top-[12%]">
        <div className="hero-zoom absolute inset-0">
          <BgImage src="/hero-festa-mobile.webp" className="object-cover object-[35%_center] sm:hidden" priority sizes="100vw" />
          <BgImage src="/hero-festa.webp" className="hidden object-cover sm:block" priority sizes="100vw" />
        </div>
      </div>
      {/* escurece a esquerda (texto) e a base (card flutuante), mantendo o brilho do pôr do sol à direita */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/88 via-[#1a0f08]/50 to-transparent sm:via-[#1a0f08]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f08]/80 via-transparent to-[#1a0f08]/25" />

      <div className="absolute inset-0 flex items-end">
        <div className="mx-auto w-full max-w-6xl px-6 pb-28 pt-16 sm:pb-40 sm:pt-28">
          <div className="max-w-2xl">
            <span className="hero-in inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm" style={{ ["--i" as string]: 0 }}>
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Festas e eventos
            </span>
            <h1 className="hero-in mt-5 font-display text-[38px] font-extrabold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-[72px]" style={{ ["--i" as string]: 1 }}>
              Encontre quem faz <span className="text-[#ffb08f]">sua festa acontecer</span>.
            </h1>
            <p className="hero-in mt-5 max-w-lg text-[15px] leading-relaxed text-white/85 sm:text-[17px]" style={{ ["--i" as string]: 2 }}>
              Buffet, decoração, animação, fotografia e muito mais. Publique o que você precisa e receba propostas de fornecedores da sua região.
            </p>
            <div className="hero-in mt-8 flex flex-wrap items-center gap-3" style={{ ["--i" as string]: 3 }}>
              <Link
                href="#publicar-pedido"
                className="inline-flex items-center gap-2 rounded-xl bg-accent-strong px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_30px_-8px_rgba(210,68,32,0.7)] transition-[transform,background-color] duration-150 hover:bg-accent-dark active:scale-[0.97]"
              >
                Publicar pedido grátis
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="/busca"
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-[15px] font-bold text-white backdrop-blur-sm transition-[transform,background-color] duration-150 hover:bg-white/20 active:scale-[0.97]"
              >
                Buscar fornecedores
              </Link>
            </div>
          </div>

          <ul className="hero-in mt-10 hidden flex-wrap gap-x-6 gap-y-2 text-[12.5px] font-semibold text-white/80 sm:flex" style={{ ["--i" as string]: 4 }}>
            {CONFIANCA.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="text-[#ffb08f]">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
