import crypto from "crypto";
import type { Clausula, DadosContrato } from "@/lib/contratos";

/** Registro guardado quando o cliente assina o contrato online. */
export type AssinaturaContrato = {
  nome: string;
  cpf: string; // só dígitos
  ip: string | null;
  userAgent: string | null;
  hash: string; // SHA-256 do conteúdo no momento da assinatura
  canal?: "whatsapp" | "email" | "manual"; // como o código de confirmação chegou ao cliente
};

/** Aceite eletrônico da empresa (Contratada): gravado quando ela libera o contrato para assinatura. */
export type AceiteEmpresaContrato = {
  em: string; // ISO
  ip: string | null;
  representante: string | null;
};

export const ROTULO_CANAL: Record<string, string> = {
  whatsapp: "código enviado ao WhatsApp do contratante",
  email: "código enviado ao e-mail do contratante",
  manual: "código informado pela contratada ao contratante",
};

export const TEXTO_ACEITE =
  "Li o contrato inteiro e concordo com todas as cláusulas. Entendo que esta assinatura eletrônica tem validade jurídica (Lei 14.063/2020).";

export function novoTokenAssinatura(): string {
  return crypto.randomBytes(24).toString("base64url"); // 32 caracteres, 192 bits
}

export function tokenValido(t: string): boolean {
  return /^[A-Za-z0-9_-]{20,48}$/.test(t);
}

/** Impressão digital do conteúdo do contrato: se qualquer palavra mudar depois, o hash muda. */
export function hashDoContrato(c: { titulo: string; dados: DadosContrato; clausulas: Clausula[]; cnpj: string }): string {
  const canon = JSON.stringify({
    t: c.titulo,
    c: c.cnpj,
    d: Object.entries(c.dados).sort(([a], [b]) => a.localeCompare(b)),
    l: c.clausulas.map((x) => [x.titulo, x.texto]),
  });
  return crypto.createHash("sha256").update(canon).digest("hex");
}

export const soDigitos = (v: string) => v.replace(/\D/g, "");

export function cpfValido(v: string): boolean {
  const c = soDigitos(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(c[i]) * (n + 1 - i);
    const dv = ((soma * 10) % 11) % 10;
    if (dv !== Number(c[n])) return false;
  }
  return true;
}

export function formatarCpf(v: string): string {
  const c = soDigitos(v);
  return c.length === 11 ? `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}` : v;
}

/** CPF parcialmente escondido para a folha de assinatura: ***.456.789-** */
export function cpfMascarado(v: string): string {
  const c = soDigitos(v);
  return c.length === 11 ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : "";
}

export function dataHoraBR(d: Date): string {
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium" });
}

export function mascararTelefone(v: string): string {
  const d = soDigitos(v).replace(/^55(?=\d{10,11}$)/, "");
  if (d.length < 10) return "";
  return `(${d.slice(0, 2)}) *****-${d.slice(-4)}`;
}

export function mascararEmail(v: string): string {
  const [u, dom] = v.trim().split("@");
  if (!u || !dom) return "";
  return `${u[0]}${"*".repeat(Math.max(2, Math.min(u.length - 1, 6)))}@${dom}`;
}

export function emailValido(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

/** Hash do código de 6 dígitos (o código em si nunca fica no banco). */
export function hashCodigo(contratoId: string, codigo: string): string {
  return crypto.createHmac("sha256", process.env.SESSION_SECRET ?? "dev-secret-change-me").update(`${contratoId}|${codigo}`).digest("hex");
}

export function novoCodigo(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export const VALIDADE_LINK_DIAS = 7;
export const VALIDADE_CODIGO_MIN = 10;
export const MAX_TENTATIVAS_CODIGO = 5;
export const MINUTOS_SESSAO_ASSINATURA = 30;
