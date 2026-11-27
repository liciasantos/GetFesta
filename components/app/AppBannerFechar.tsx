"use client";

import { useState, useSyncExternalStore } from "react";

const CHAVE = "gf_app_banner_fechado_ate";
const DIAS = 30;
const semAssinatura = () => () => {};

function lerFechado(): boolean {
  try {
    return Number(localStorage.getItem(CHAVE) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

/** × do AppBanner nos painéis: esconde por 30 dias neste aparelho. No
 * servidor conta como fechado (nada pisca antes de ler o aparelho). */
export default function AppBannerFechar({ children }: { children: React.ReactNode }) {
  const fechadoAntes = useSyncExternalStore(semAssinatura, lerFechado, () => true);
  const [fechadoAgora, setFechadoAgora] = useState(false);
  if (fechadoAntes || fechadoAgora) return null;

  function fechar() {
    try {
      localStorage.setItem(CHAVE, String(Date.now() + DIAS * 24 * 60 * 60 * 1000));
    } catch {}
    setFechadoAgora(true);
  }

  return (
    <div className="relative [@media(display-mode:standalone)]:hidden">
      {children}
      <button
        type="button"
        onClick={fechar}
        aria-label="Fechar aviso do app"
        className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg text-[20px] leading-none text-white/60 hover:bg-white/10 hover:text-white"
      >
        ×
      </button>
    </div>
  );
}
