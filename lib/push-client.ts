/** Ativação de notificações push no aparelho (só no navegador). Usada pelo
 * aviso dentro do app instalado; a página /baixar-app tem o próprio fluxo. */

export function chaveParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const bin = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function pushSuportado(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function inscricaoPushAtual(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Pede a permissão (precisa vir de um toque da pessoa) e inscreve o aparelho.
 * Retorna a inscrição, ou null se a pessoa não permitiu. */
export async function inscreverAparelho(chavePublica: string): Promise<PushSubscription | null> {
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") return null;
  let reg = await navigator.serviceWorker.getRegistration("/");
  if (!reg) reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  return (
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chavePublica) }))
  );
}
