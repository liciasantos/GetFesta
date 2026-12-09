"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui";
import BgImage from "@/components/BgImage";
import type { HeroBanner } from "@/lib/data/banners";
import { registrarCliqueBannerHero } from "@/lib/actions/banners";

const ROTATE_MS = 7000;

function BotaoLink({
  href,
  onClick,
  className,
  children,
}: {
  href: string;
  onClick?: () => void;
  className: string;
  children: ReactNode;
}) {
  // links externos (WhatsApp do anunciante) abrem em outra aba
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}

/** Hero da home: o primeiro slide é o da marca (`marca`) e os seguintes são
 * os anúncios administrados em /admin/hero (espaço pago). Sem anúncio ativo,
 * só o slide da marca aparece. */
export default function Hero({ banners, marca }: { banners: HeroBanner[]; marca: ReactNode }) {
  const [index, setIndex] = useState(0);
  const total = banners.length + 1;

  useEffect(() => {
    if (total < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % total), ROTATE_MS);
    return () => clearInterval(t);
  }, [total]);

  return (
    <section className="parallax-ref relative isolate min-h-[560px] w-full overflow-hidden bg-[#1a120d] sm:min-h-[660px] lg:min-h-[720px]">
      <div
        aria-hidden={index !== 0}
        inert={index !== 0}
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${index === 0 ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {marca}
      </div>

      {banners.map((b, i) => {
        const ativo = index === i + 1;
        const clique = () => b.empresa_id && void registrarCliqueBannerHero(b.empresa_id);
        return (
          <div
            key={b.id}
            aria-hidden={!ativo}
            inert={!ativo}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${ativo ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* imagem propria pro mobile (evita corte/alinhamento ruim da
                versao larga do desktop em telas estreitas) - cai pra mesma
                imagem se o admin nao cadastrou uma versao mobile. */}
            <div className="parallax-topo absolute inset-x-0 bottom-0 -top-[12%]">
              <BgImage src={b.imagem_fundo_mobile || b.imagem_fundo} className="object-cover sm:hidden" sizes="100vw" />
              <BgImage src={b.imagem_fundo} className="hidden object-cover sm:block" sizes="100vw" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
            <div className="absolute inset-0 flex items-end">
              <div className="mx-auto w-full max-w-6xl px-6 pb-28 pt-16 sm:pb-40 sm:pt-28">
                <div className="max-w-xl">
                  <Badge tone="ad">Anúncio</Badge>
                  <h2 className="mt-3 font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
                    {b.titulo}
                  </h2>
                  {b.texto && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/85">{b.texto}</p>}
                  {b.botao_label && b.botao_url && (
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <BotaoLink
                        href={b.botao_url}
                        onClick={clique}
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-[15px] font-bold text-accent-dark transition-[transform,background-color] duration-150 hover:bg-white/90 active:scale-[0.97]"
                      >
                        {b.botao_label}
                      </BotaoLink>
                      {b.botao2_label && b.botao2_url && (
                        <BotaoLink
                          href={b.botao2_url}
                          onClick={clique}
                          className="inline-flex items-center gap-2 rounded-xl border border-white/50 bg-white/10 px-6 py-3.5 text-[15px] font-bold text-white backdrop-blur-sm transition-[transform,background-color] duration-150 hover:bg-white/20 active:scale-[0.97]"
                        >
                          {b.botao2_label}
                        </BotaoLink>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {total > 1 && (
        <div className="absolute inset-x-0 bottom-24 z-10 sm:bottom-32">
          <div className="mx-auto flex max-w-6xl gap-1.5 px-6">
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={i === 0 ? "Ver apresentação da GetFesta" : `Ver anúncio ${banners[i - 1].titulo}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/60"}`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
