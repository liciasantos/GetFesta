"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { emailShell, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/google-oauth";
import {
  CONTEXTOS_FEEDBACK,
  LIMITE_FEEDBACK_DIA,
  PESQUISA_GERAL,
  STATUS_FEEDBACK,
  TIPOS_FEEDBACK,
  type ContextoFeedback,
  type TipoFeedback,
  pesquisaGeralNoAr,
  perguntaPorNotaNps,
} from "@/lib/feedback";

export type FeedbackState = { ok?: boolean; error?: string } | undefined;

const PERFIL_LABEL: Record<string, string> = {
  cliente: "Cliente",
  empresa: "Empresa",
  profissional: "Profissional",
};

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Só caminhos internos (evita guardar URL externa / query gigante). */
function limparPagina(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  if (!s.startsWith("/") || s.startsWith("//")) return null;
  return s.slice(0, 300);
}

function limparDispositivo(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "");
  return ["celular", "tablet", "computador"].includes(s) ? s : null;
}

/** E-mail pra cada conta de admin. Nunca lança erro. */
async function avisarAdmins(id: string) {
  try {
    const [fb, admins] = await Promise.all([
      queryOne<{
        perfil: string;
        tipo: string;
        nota: number | null;
        nota_nps: number | null;
        mensagem: string | null;
        desejo: string | null;
        contexto: string | null;
        pagina: string | null;
        dispositivo: string | null;
        nome: string;
        email: string | null;
      }>(
        `SELECT f.perfil, f.tipo, f.nota, f.nota_nps, f.mensagem, f.desejo, f.contexto, f.pagina, f.dispositivo,
                COALESCE(e.nome_fantasia, p.nome, c.nome, u.email, '—') AS nome, u.email
           FROM feedbacks f
           LEFT JOIN usuarios u ON u.id = f.usuario_id
           LEFT JOIN empresas e ON e.usuario_id = f.usuario_id
           LEFT JOIN profissionais p ON p.usuario_id = f.usuario_id
           LEFT JOIN clientes c ON c.usuario_id = f.usuario_id
          WHERE f.id = $1`,
        [id],
      ),
      query<{ email: string }>(
        `SELECT email FROM usuarios WHERE tipo = 'admin' AND email IS NOT NULL`,
      ),
    ]);
    if (!fb || admins.length === 0) return;

    const tipoLabel =
      fb.nota_nps !== null
        ? `Pesquisa, nota ${fb.nota_nps}`
        : (TIPOS_FEEDBACK[fb.tipo as TipoFeedback]?.label ?? fb.tipo);
    const estrelas = fb.nota
      ? "★".repeat(fb.nota) + "☆".repeat(5 - fb.nota)
      : null;
    const linha = (rotulo: string, valor: string | null) =>
      valor
        ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7684;white-space:nowrap;">${rotulo}</td><td style="padding:3px 0;">${valor}</td></tr>`
        : "";
    const bloco = (titulo: string | null, texto: string) =>
      (titulo
        ? `<p style="margin:0 0 6px;font-size:12px;font-weight:bold;color:#6b7684;">${esc(titulo)}</p>`
        : "") +
      `<div style="margin:0 0 16px;padding:12px 14px;border-radius:10px;background:#fbf9f6;border:1px solid #e8e1d5;white-space:pre-wrap;">${esc(texto)}</div>`;
    const ehPesquisa = fb.nota_nps !== null;
    const corpo =
      (fb.mensagem
        ? bloco(
            ehPesquisa ? perguntaPorNotaNps(fb.nota_nps!) : null,
            fb.mensagem,
          )
        : "") +
      (fb.desejo
        ? bloco("O que gostaria que a GetFesta tivesse", fb.desejo)
        : "") +
      `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:13px;">` +
      linha(
        "De",
        `<b>${esc(fb.nome)}</b> (${PERFIL_LABEL[fb.perfil] ?? fb.perfil})`,
      ) +
      linha("E-mail", fb.email ? esc(fb.email) : null) +
      linha(
        "Nota",
        estrelas ? `<span style="color:#e0a100;">${estrelas}</span>` : null,
      ) +
      linha("Nota (0 a 10)", ehPesquisa ? `<b>${fb.nota_nps}</b>` : null) +
      linha(
        "Pergunta",
        fb.contexto
          ? esc(
              CONTEXTOS_FEEDBACK[fb.contexto as ContextoFeedback] ??
                fb.contexto,
            )
          : null,
      ) +
      linha("Página", fb.pagina ? esc(fb.pagina) : null) +
      linha("Aparelho", fb.dispositivo) +
      `</table>`;

    const subject = `Feedback (${tipoLabel}) de ${fb.nome}`;
    const html = emailShell({
      preheader: (fb.mensagem ?? fb.desejo)?.slice(0, 90) ?? subject,
      heading: `Novo feedback: ${tipoLabel}`,
      bodyHtml: corpo,
      ctaLabel: "Ver no admin",
      ctaUrl: `${getAppUrl()}/admin/feedbacks`,
      footerNote: "Você recebe este e-mail por ser administrador da GetFesta.",
    });
    for (const a of admins) await sendEmail({ to: a.email, subject, html });
  } catch (err) {
    console.error("Falha ao avisar admins do feedback:", err);
  }
}

/** Usuário logado (cliente, empresa ou profissional) manda um feedback - pelo
 * formulário de /feedback ou pela pergunta rápida depois de uma ação. */
export async function enviarFeedback(
  _prev: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  const session = await getSession();
  if (!session || session.tipo === "admin")
    return { error: "Entre na sua conta para enviar feedback." };

  const tipo = String(formData.get("tipo") ?? "") as TipoFeedback;
  if (!(tipo in TIPOS_FEEDBACK))
    return { error: "Escolha o tipo do feedback." };

  const notaBruta = Number(formData.get("nota"));
  const nota =
    Number.isInteger(notaBruta) && notaBruta >= 1 && notaBruta <= 5
      ? notaBruta
      : null;
  const mensagem =
    String(formData.get("mensagem") ?? "")
      .trim()
      .slice(0, 3000) || null;
  const contextoBruto = String(formData.get("contexto") ?? "");
  // a pesquisa geral tem a própria action (nota de 0 a 10)
  const contexto =
    contextoBruto in CONTEXTOS_FEEDBACK &&
    contextoBruto !== PESQUISA_GERAL.contexto
      ? contextoBruto
      : null;

  if (tipo === "avaliacao") {
    if (!nota) return { error: "Escolha uma nota de 1 a 5." };
  } else if (!mensagem || mensagem.length < 5) {
    return { error: "Conte um pouco mais (pelo menos algumas palavras)." };
  }

  const recentes = await queryOne<{ n: number }>(
    `SELECT count(*)::int AS n FROM feedbacks WHERE usuario_id = $1 AND criado_em > now() - interval '24 hours'`,
    [session.usuarioId],
  );
  if ((recentes?.n ?? 0) >= LIMITE_FEEDBACK_DIA) {
    return {
      error:
        "Você já enviou vários feedbacks hoje. Obrigado! Tente de novo amanhã.",
    };
  }

  const novo = await queryOne<{ id: string }>(
    `INSERT INTO feedbacks (usuario_id, perfil, tipo, nota, mensagem, contexto, pagina, dispositivo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [
      session.usuarioId,
      session.tipo,
      tipo,
      nota,
      mensagem,
      contexto,
      limparPagina(formData.get("pagina")),
      limparDispositivo(formData.get("dispositivo")),
    ],
  );
  if (novo) after(() => avisarAdmins(novo.id));
  revalidatePath("/admin/feedbacks");
  return { ok: true };
}

/** Resposta do pop-up da pesquisa geral: nota de 0 a 10 (obrigatória),
 * comentário e "o que gostaria que a GetFesta tivesse" (opcionais). Uma
 * resposta por pessoa; se já respondeu (outra aba/aparelho), só confirma. */
export async function enviarPesquisaGeral(
  _prev: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  const session = await getSession();
  if (!session || session.tipo === "admin")
    return { error: "Entre na sua conta para responder." };
  if (!pesquisaGeralNoAr()) return { ok: true };

  const notaBruta = String(formData.get("nota") ?? "");
  const nota = /^\d{1,2}$/.test(notaBruta) ? Number(notaBruta) : NaN;
  if (!(nota >= 0 && nota <= 10))
    return { error: "Escolha uma nota de 0 a 10." };
  const mensagem =
    String(formData.get("mensagem") ?? "")
      .trim()
      .slice(0, 3000) || null;
  const desejo =
    String(formData.get("desejo") ?? "")
      .trim()
      .slice(0, 3000) || null;

  let novo: { id: string } | null;
  try {
    novo = await queryOne<{ id: string }>(
      `INSERT INTO feedbacks (usuario_id, perfil, tipo, nota_nps, mensagem, desejo, contexto, pagina, dispositivo)
     SELECT $1::uuid, $2::varchar, 'avaliacao', $3::smallint, $4::text, $5::text, $6::varchar, $7::varchar, $8::varchar
      WHERE NOT EXISTS (SELECT 1 FROM feedbacks WHERE usuario_id = $1::uuid AND contexto = $6::varchar)
     RETURNING id`,
      [
        session.usuarioId,
        session.tipo,
        nota,
        mensagem,
        desejo,
        PESQUISA_GERAL.contexto,
        limparPagina(formData.get("pagina")),
        limparDispositivo(formData.get("dispositivo")),
      ],
    );
  } catch (err) {
    console.error("Falha ao salvar a pesquisa geral:", err);
    return {
      error: "Não conseguimos enviar agora. Tente de novo em instantes.",
    };
  }
  if (novo) after(() => avisarAdmins(novo.id));
  revalidatePath("/admin/feedbacks");
  return { ok: true };
}

/** Admin muda o status / anotação interna de um feedback. */
export async function atualizarFeedback(
  _prev: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  const session = await getSession();
  if (!session || session.tipo !== "admin") return { error: "Sem permissão." };
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^\d+$/.test(id) || !(status in STATUS_FEEDBACK))
    return { error: "Dados inválidos." };
  const notaAdmin =
    String(formData.get("notaAdmin") ?? "")
      .trim()
      .slice(0, 2000) || null;
  await query(
    `UPDATE feedbacks SET status = $2, nota_admin = $3, atualizado_em = now() WHERE id = $1`,
    [id, status, notaAdmin],
  );
  revalidatePath("/admin/feedbacks");
  return { ok: true };
}
