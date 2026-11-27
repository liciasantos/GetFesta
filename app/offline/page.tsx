import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sem internet · GetFesta",
  robots: { index: false },
};

/** Mostrada pelo app instalado (public/sw.js) quando a página não carrega por
 * falta de conexão. Estática: fica guardada no aparelho. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={72} height={72} className="rounded-2xl" />
      <h1 className="mt-5 font-display text-2xl font-extrabold">Você está sem internet</h1>
      <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
        Assim que a conexão voltar, a GetFesta abre normalmente. Confira o Wi-Fi ou os dados móveis e tente de novo.
      </p>
      {/* <a> de propósito: recarrega de verdade (Link tentaria navegar sem internet) */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-accent-strong px-5 text-[15px] font-bold text-white"
      >
        Tentar de novo
      </a>
    </div>
  );
}
