/** Tipo de aparelho pela largura da tela - vai junto do feedback pra ajudar a
 * reproduzir problemas de layout. */
export function dispositivoAtual(): "celular" | "tablet" | "computador" {
  if (typeof window === "undefined") return "computador";
  const w = window.innerWidth;
  return w < 640 ? "celular" : w < 1024 ? "tablet" : "computador";
}
