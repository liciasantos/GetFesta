"use client";

import { registrarCliqueAnuncio } from "@/lib/actions/anuncios";
import type { Anuncio } from "@/lib/data/anuncios";
import type { LocalAnuncio } from "@/lib/anuncios";
import { Icon } from "@/components/Icon";

/** Card de anúncio pago: a tarja "Anúncio pago" fica sempre visível sobre a
 * imagem (ou no topo, sem imagem). O card inteiro é o link; o clique é
 * registrado sem segurar a navegação. `deitado` = imagem à esquerda (quando
 * há um anúncio só no espaço). */
export default function AnuncioCard({
  anuncio,
  local,
  deitado = false,
}: {
  anuncio: Anuncio;
  local: LocalAnuncio;
  deitado?: boolean;
}) {
  const tarja = (
    <span className="inline-flex items-center rounded-full bg-text/85 px-2 py-0.5 text-[10px] font-bold uppercase sm:px-2.5 sm:py-1 sm:text-[10.5px] tracking-wide text-white">
      Anúncio pago
    </span>
  );

  return (
    <a
      href={anuncio.url}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={() => void registrarCliqueAnuncio(anuncio.id, local)}
      className={`group flex flex-row overflow-hidden rounded-2xl border border-border bg-surface transition-shadow hover:shadow-card-hover ${
        deitado ? "" : "sm:flex-col"
      }`}
    >
      {anuncio.imagem ? (
        <div
          className={`relative w-[38%] max-w-[150px] shrink-0 overflow-hidden bg-surface-alt ${
            deitado
              ? "sm:w-[42%] sm:max-w-none"
              : "sm:aspect-[16/9] sm:w-full sm:max-w-none"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={anuncio.imagem}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
          />
          <span className="absolute left-2 top-2 sm:left-3 sm:top-3">
            {tarja}
          </span>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3.5 sm:gap-1.5 sm:p-5">
        {!anuncio.imagem && <span className="mb-1">{tarja}</span>}
        <span className="text-[12px] font-semibold text-muted">
          {anuncio.anunciante}
        </span>
        <span className="font-display text-[15px] font-extrabold leading-snug text-text sm:text-[17px]">
          {anuncio.titulo}
        </span>
        {anuncio.texto && (
          <span className="line-clamp-2 text-[13px] leading-relaxed text-muted sm:line-clamp-none sm:text-[13.5px]">
            {anuncio.texto}
          </span>
        )}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-1.5 text-[13.5px] sm:pt-2 font-bold text-accent-dark group-hover:underline">
          {anuncio.botao_label}
          <Icon name="arrowRight" className="h-4 w-4" />
        </span>
      </div>
    </a>
  );
}
