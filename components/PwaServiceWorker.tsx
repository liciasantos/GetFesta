"use client";

import { useEffect } from "react";

/** Registra o service worker do app (public/sw.js). Sem ele o site não pode
 * ser instalado nem receber notificações. Se a página já terminou de
 * carregar quando este efeito roda (o caso comum), registra na hora. */
export default function PwaServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const registrar = () =>
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
        console.error("Falha ao registrar o service worker do app", error);
      });
    if (document.readyState === "complete") {
      registrar();
      return;
    }
    window.addEventListener("load", registrar, { once: true });
    return () => window.removeEventListener("load", registrar);
  }, []);

  return null;
}
