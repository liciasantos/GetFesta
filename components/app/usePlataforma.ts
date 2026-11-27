"use client";

import { useSyncExternalStore } from "react";

/** Onde a pessoa está abrindo o site - decide o passo a passo de instalação
 * e se dá pra ativar notificações. */
export type Plataforma = {
  /** null no servidor / antes de hidratar */
  so: "ios" | "android" | "desktop" | null;
  /** já abriu pelo ícone do app instalado */
  instalado: boolean;
  /** navegador interno de Instagram/Facebook/TikTok/WhatsApp - não instala */
  navegadorDeApp: boolean;
  /** iPhone fora do Safari (Chrome/Firefox no iOS: até instalam no iOS 16.4+, mas o caminho muda) */
  iosForaDoSafari: boolean;
  /** Chrome/Edge guardou o pedido de instalação: dá pra instalar com 1 toque */
  podeInstalarDireto: boolean;
};

type EventoInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

declare global {
  interface Window {
    __gfInstall?: EventoInstalacao | null;
  }
}

const SERVIDOR: Plataforma = { so: null, instalado: false, navegadorDeApp: false, iosForaDoSafari: false, podeInstalarDireto: false };

let cache: { chave: string; valor: Plataforma } | null = null;

function ler(): Plataforma {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const instalado =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const navegadorDeApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Line\/|WhatsApp/i.test(ua);
  const iosForaDoSafari = ios && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const podeInstalarDireto = Boolean(window.__gfInstall);
  const chave = [ios, android, instalado, navegadorDeApp, iosForaDoSafari, podeInstalarDireto].join();
  if (cache?.chave === chave) return cache.valor;
  const valor: Plataforma = {
    so: ios ? "ios" : android ? "android" : "desktop",
    instalado,
    navegadorDeApp,
    iosForaDoSafari,
    podeInstalarDireto,
  };
  cache = { chave, valor };
  return valor;
}

function assinar(avisar: () => void) {
  window.addEventListener("gf-install", avisar);
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", avisar);
  return () => {
    window.removeEventListener("gf-install", avisar);
    mq.removeEventListener("change", avisar);
  };
}

export function usePlataforma(): Plataforma {
  return useSyncExternalStore(assinar, ler, () => SERVIDOR);
}

/** Abre a janela "Instalar app" do Chrome/Edge. Retorna false se não houver. */
export async function pedirInstalacao(): Promise<boolean> {
  const ev = window.__gfInstall;
  if (!ev) return false;
  await ev.prompt();
  const escolha = await ev.userChoice.catch(() => null);
  window.__gfInstall = null;
  window.dispatchEvent(new Event("gf-install"));
  return escolha?.outcome === "accepted";
}
