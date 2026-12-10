"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getContratoPorToken } from "@/lib/data/contratos";
import {
  MAX_TENTATIVAS_CODIGO,
  VALIDADE_CODIGO_MIN,
  emailValido,
  hashCodigo,
  mascararEmail,
  mascararTelefone,
  novoCodigo,
  soDigitos,
} from "@/lib/assinatura";
import { abrirSessaoAssinatura } from "@/lib/assinatura-sessao";
import { emailShell, sendEmailConfirmado } from "@/lib/email";
import { enviarTexto, resolverChatId, wahaConfigurado } from "@/lib/whatsapp/waha";
import { SITE_URL } from "@/lib/site-url";

export type CodigoState = { ok?: boolean; erro?: string; canal?: "whatsapp" | "email"; destino?: string } | undefined;
export type VerificarState = { erro?: string; ok?: boolean } | undefined;

async function ipDaRequisicao(): Promise<string | null> {
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  return ((xff ? xff.split(",")[0].trim() : h.get("x-real-ip")) || null)?.slice(0, 64) ?? null;
}

async function registrarEvento(contratoId: string, tipo: string) {
  try {
    await query(`INSERT INTO contrato_eventos (contrato_id, tipo, ip) VALUES ($1,$2,$3)`, [contratoId, tipo, await ipDaRequisicao()]);
  } catch {
    /* histórico é auxiliar */
  }
}

/** Manda o código de 6 dígitos para o WhatsApp (ou e-mail) que a empresa cadastrou no contrato. */
export async function pedirCodigoAssinatura(token: string, canalPedido: "whatsapp" | "email"): Promise<CodigoState> {
  const achado = await getContratoPorToken(token);
  if (!achado) return { erro: "Link inválido ou expirado. Peça um novo link à empresa." };
  const { contrato, empresa } = achado;

  const tel = soDigitos(contrato.dados.clienteWhatsapp);
  const email = contrato.dados.clienteEmail.trim();
  const temTel = tel.length >= 10;
  const temEmail = emailValido(email);
  if (!temTel && !temEmail) return { erro: "Esse contrato não tem WhatsApp nem e-mail cadastrado. Fale com a empresa." };

  // limites: 1 código por minuto, 4 por 15 minutos, 12 por dia
  const uso = await queryOne<{ ultimo: Date | null; q15: string; q24: string }>(
    `SELECT max(criado_em) AS ultimo,
            count(*) FILTER (WHERE criado_em > now() - interval '15 minutes')::text AS q15,
            count(*) FILTER (WHERE criado_em > now() - interval '24 hours')::text AS q24
       FROM contrato_codigos WHERE contrato_id = $1`,
    [contrato.id]
  );
  if (uso?.ultimo && Date.now() - new Date(uso.ultimo).getTime() < 60_000) return { erro: "Aguarde 1 minuto para pedir outro código." };
  if (Number(uso?.q15 ?? 0) >= 4 || Number(uso?.q24 ?? 0) >= 12) return { erro: "Muitos pedidos de código. Tente de novo mais tarde." };

  const codigo = novoCodigo();
  const texto = `*${empresa.nomeFantasia}* - seu código para assinar o contrato é *${codigo}*. Vale por ${VALIDADE_CODIGO_MIN} minutos. Não compartilhe este código com ninguém.`;

  const tentarWhatsapp = async (): Promise<boolean> => {
    if (!temTel || !wahaConfigurado()) return false;
    const chat = await resolverChatId(tel.startsWith("55") ? tel : `55${tel}`);
    if (!chat.chatId) return false;
    return (await enviarTexto(chat.chatId, texto)).ok;
  };
  const tentarEmail = async (): Promise<boolean> => {
    if (!temEmail) return false;
    try {
      return await sendEmailConfirmado({
        to: email,
        subject: `Seu código para assinar o contrato: ${codigo}`,
        html: emailShell({
          preheader: `Código ${codigo}`,
          heading: "Código para assinar o contrato",
          bodyHtml: `<p style="margin:0 0 12px;">Use o código abaixo para abrir o contrato de <b>${empresa.nomeFantasia.replace(/</g, "&lt;")}</b>:</p><p style="margin:0 0 12px;font-size:28px;font-weight:bold;letter-spacing:6px;">${codigo}</p>`,
          ctaLabel: "Voltar ao contrato",
          ctaUrl: `${SITE_URL}/assinar/${token}`,
          footerNote: `O código vale por ${VALIDADE_CODIGO_MIN} minutos. Se você não esperava este contrato, ignore este e-mail e não compartilhe o código.`,
        }),
      });
    } catch {
      return false;
    }
  };

  let canal: "whatsapp" | "email" | null = null;
  if (canalPedido === "whatsapp") {
    if (await tentarWhatsapp()) canal = "whatsapp";
    else if (await tentarEmail()) canal = "email"; // plano B automático
  } else if (await tentarEmail()) canal = "email";
  else if (await tentarWhatsapp()) canal = "whatsapp";
  if (!canal) return { erro: "Não conseguimos enviar o código agora. Tente de novo em instantes ou fale com a empresa." };

  await query(`UPDATE contrato_codigos SET usado_em = now() WHERE contrato_id = $1 AND usado_em IS NULL`, [contrato.id]); // só o último vale
  await query(`INSERT INTO contrato_codigos (contrato_id, codigo_hash, canal, expira_em) VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)`, [
    contrato.id,
    hashCodigo(contrato.id, codigo),
    canal,
    String(VALIDADE_CODIGO_MIN),
  ]);
  await registrarEvento(contrato.id, "codigo_enviado");
  return { ok: true, canal, destino: canal === "whatsapp" ? mascararTelefone(tel) : mascararEmail(email) };
}

/** Confere código + CPF. Só se os dois baterem o contrato é liberado (sessão de 30 minutos). */
export async function verificarCodigoAssinatura(token: string, _prev: VerificarState, formData: FormData): Promise<VerificarState> {
  const codigo = soDigitos(String(formData.get("codigo") ?? ""));
  const cpf = soDigitos(String(formData.get("cpf") ?? ""));
  if (codigo.length !== 6) return { erro: "Digite os 6 números do código." };
  if (cpf.length !== 11) return { erro: "Digite seu CPF completo." };

  const achado = await getContratoPorToken(token);
  if (!achado) return { erro: "Link inválido ou expirado. Peça um novo link à empresa." };
  const { contrato } = achado;

  const reg = await queryOne<{ id: string; codigo_hash: string; tentativas: number }>(
    `SELECT id, codigo_hash, tentativas FROM contrato_codigos
      WHERE contrato_id = $1 AND usado_em IS NULL AND expira_em > now() ORDER BY criado_em DESC LIMIT 1`,
    [contrato.id]
  );
  if (!reg) return { erro: "O código expirou ou ainda não foi pedido. Peça um novo código." };
  if (reg.tentativas >= MAX_TENTATIVAS_CODIGO) return { erro: "Muitas tentativas erradas. Peça um novo código." };

  const hashOk = (() => {
    const a = Buffer.from(hashCodigo(contrato.id, codigo));
    const b = Buffer.from(reg.codigo_hash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  })();
  const cpfOk = soDigitos(contrato.dados.clienteCpf) === cpf;

  if (!hashOk || !cpfOk) {
    await query(`UPDATE contrato_codigos SET tentativas = tentativas + 1 WHERE id = $1`, [reg.id]);
    await registrarEvento(contrato.id, "codigo_errado");
    return { erro: "Código ou CPF incorretos. Confira e tente de novo." }; // mesma mensagem: não revela qual errou
  }

  await query(`UPDATE contrato_codigos SET usado_em = now() WHERE id = $1`, [reg.id]);
  await abrirSessaoAssinatura(contrato.id);
  await registrarEvento(contrato.id, "acesso");
  revalidatePath(`/assinar/${token}`);
  return { ok: true };
}
