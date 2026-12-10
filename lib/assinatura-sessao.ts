import { cookies } from "next/headers";
import crypto from "node:crypto";
import { MINUTOS_SESSAO_ASSINATURA } from "@/lib/assinatura";

/** Sessão curta de quem confirmou o código + CPF: cookie assinado, válido para UM contrato. */
const SECRET = process.env.SESSION_SECRET ?? "dev-secret-change-me";
const nomeCookie = (contratoId: string) => `gfa_${contratoId.replace(/-/g, "").slice(0, 12)}`;
const assinar = (dados: string) => crypto.createHmac("sha256", SECRET).update(dados).digest("base64url");

export async function abrirSessaoAssinatura(contratoId: string) {
  const exp = Date.now() + MINUTOS_SESSAO_ASSINATURA * 60_000;
  const dados = `${contratoId}.${exp}`;
  const store = await cookies();
  store.set(nomeCookie(contratoId), `${exp}.${assinar(dados)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MINUTOS_SESSAO_ASSINATURA * 60,
  });
}

export async function temSessaoAssinatura(contratoId: string): Promise<boolean> {
  const store = await cookies();
  const v = store.get(nomeCookie(contratoId))?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const esperado = assinar(`${contratoId}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
