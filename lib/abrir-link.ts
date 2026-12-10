/** Abre um link externo (ex: WhatsApp) a partir de um clique. No navegador abre numa aba
 * nova; no app instalado (PWA) o window.open pode ser bloqueado e devolver null, e aí
 * navegamos direto pro link (o sistema entrega pro app do WhatsApp). Só pra client components. */
export function abrirLinkExterno(url: string) {
  const janela = window.open(url, "_blank", "noopener,noreferrer");
  if (!janela) window.location.assign(url);
}
