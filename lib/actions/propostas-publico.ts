"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getPropostaPorToken } from "@/lib/data/propostas";
import { hashDaProposta, type AceiteProposta } from "@/lib/propostas-aceite";
import { emailShell, sendEmail } from "@/lib/email";
import { enviarPush } from "@/lib/push";
import { SITE_URL } from "@/lib/site-url";

export type AceiteActionState = { ok?: boolean; error?: string; recusada?: boolean } | undefined;

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function avisarEmpresa(empresaId: string, propostaId: string, titulo: string, resultado: "aceitou" | "recusou", quem: string, motivo?: string) {
  const verbo = resultado === "aceitou" ? "aceitou" : "recusou";
  try {
    const dono = await queryOne<{ email: string | null }>(`SELECT email FROM usuarios WHERE id = $1`, [empresaId]);
    if (dono?.email) {
      await sendEmail({
        to: dono.email,
        subject: `${quem} ${verbo} a proposta`,
        html: emailShell({
          preheader: `Sua proposta foi ${resultado === "aceitou" ? "aceita" : "recusada"} online.`,
          heading: resultado === "aceitou" ? "Proposta aceita 🎉" : "Proposta recusada",
          bodyHtml:
            `<p style="margin:0 0 12px;"><b>${escapar(quem)}</b> ${verbo} a proposta <b>${escapar(titulo)}</b>.</p>` +
            (motivo ? `<p style="margin:0 0 12px;">Motivo informado: ${escapar(motivo)}</p>` : "") +
            (resultado === "aceitou" ? `<p style="margin:0 0 12px;">Agora você pode criar o contrato a partir dela, em um clique.</p>` : ""),
          ctaLabel: "Abrir a proposta",
          ctaUrl: `${SITE_URL}/painel/propostas/${propostaId}`,
          footerNote: "O aceite fica registrado com data, hora e IP.",
        }),
      });
    }
  } catch {
    /* o aceite continua valendo se o e-mail falhar */
  }
  await enviarPush([empresaId], {
    titulo: resultado === "aceitou" ? "🎉 Proposta aceita" : "Proposta recusada",
    texto: `${quem} ${verbo} a proposta ${titulo}`,
    url: `/painel/propostas/${propostaId}`,
    tag: `proposta:${propostaId}`,
  });
}

/** O cliente aceita a proposta pelo link: nome + confirmação, com data, hora e IP registrados. */
export async function aceitarProposta(token: string, _prev: AceiteActionState, formData: FormData): Promise<AceiteActionState> {
  const nome = String(formData.get("nome") ?? "").trim().replace(/\s+/g, " ");
  if (nome.length < 3 || !nome.includes(" ")) return { error: "Digite seu nome completo para aceitar." };
  if (nome.length > 180) return { error: "Nome muito longo." };
  if (formData.get("confirmo") !== "on") return { error: "Marque a confirmação para aceitar a proposta." };

  const p = await getPropostaPorToken(token);
  if (!p) return { error: "Link inválido." };
  if (p.status !== "enviada" || p.aceitaEm || p.recusadaEm) return { error: "Esta proposta não está mais disponível para aceite." };
  if (p.vencida) return { error: "Esta proposta venceu. Peça uma nova à empresa." };

  const h = await headers();
  const xff = h.get("x-forwarded-for");
  const ip = ((xff ? xff.split(",")[0].trim() : h.get("x-real-ip")) || null)?.slice(0, 64) ?? null;
  const evidencia: AceiteProposta = {
    nome: nome.slice(0, 180),
    ip,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    hash: hashDaProposta({ titulo: p.titulo, dados: p.dados, itens: p.itens, secoes: p.secoes, cnpj: p.cnpj }),
  };

  // só grava se ainda estiver pendente (duplo clique ou 2 pessoas com o mesmo link)
  const gravou = await queryOne<{ id: string }>(
    `UPDATE propostas SET status = 'aceita', aceita_em = now(), aceite = $2, atualizado_em = now()
      WHERE token = $1 AND status = 'enviada' AND aceita_em IS NULL AND recusada_em IS NULL
        AND (COALESCE(dados->>'validade', '') = '' OR (dados->>'validade')::date >= (now() AT TIME ZONE 'America/Sao_Paulo')::date)
      RETURNING id`,
    [token, JSON.stringify(evidencia)]
  );
  if (!gravou) return { error: "Esta proposta não está mais disponível para aceite." };

  await avisarEmpresa(p.empresaId, p.id, p.titulo, "aceitou", evidencia.nome);
  revalidatePath("/painel/propostas");
  revalidatePath(`/proposta/${token}`);
  return { ok: true };
}

/** O cliente recusa a proposta pelo link (motivo opcional). */
export async function recusarProposta(token: string, _prev: AceiteActionState, formData: FormData): Promise<AceiteActionState> {
  const motivo = String(formData.get("motivo") ?? "").trim().slice(0, 300);
  const p = await getPropostaPorToken(token);
  if (!p) return { error: "Link inválido." };
  if (p.status !== "enviada" || p.aceitaEm || p.recusadaEm) return { error: "Esta proposta não está mais disponível." };

  const gravou = await queryOne<{ id: string }>(
    `UPDATE propostas SET status = 'recusada', recusada_em = now(), recusa_motivo = $2, atualizado_em = now()
      WHERE token = $1 AND status = 'enviada' AND aceita_em IS NULL AND recusada_em IS NULL RETURNING id`,
    [token, motivo || null]
  );
  if (!gravou) return { error: "Esta proposta não está mais disponível." };

  await avisarEmpresa(p.empresaId, p.id, p.titulo, "recusou", p.dados.clienteNome || "O cliente", motivo || undefined);
  revalidatePath("/painel/propostas");
  revalidatePath(`/proposta/${token}`);
  return { ok: true, recusada: true };
}

/** Registra a primeira vez que o cliente abriu o link. */
export async function marcarPropostaVisualizada(token: string): Promise<void> {
  await query(`UPDATE propostas SET visualizada_em = now() WHERE token = $1 AND visualizada_em IS NULL AND status = 'enviada'`, [token]);
}
