"use server";

import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { CORTE_EMAIL_CONFIRMADO, LIMITES, MOEDAS, normalizarLinkInstagram } from "@/lib/moedas";
import { buildEmailVerificationToken } from "@/lib/email-verification";
import { buildConfirmacaoCadastroEmail, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/google-oauth";
import { participaDasMoedas } from "@/lib/data/moedas";
import { getArtigo } from "@/lib/blog";
import crypto from "node:crypto";

export type MoedasActionState = { error?: string; success?: string } | undefined;

async function participante() {
  const session = await getSession();
  if (!session || !participaDasMoedas(session.tipo)) return null;
  // e-mail conta como ok se confirmado OU se a conta já existia na estreia das moedas
  const u = await queryOne<{ id: string; email_verificado: boolean; moedas_bloqueado: boolean }>(
    `SELECT id, (email_verificado OR criado_em < $2::timestamptz) AS email_verificado, moedas_bloqueado
       FROM usuarios WHERE id = $1 AND ativo = TRUE AND banido = FALSE`,
    [session.usuarioId, CORTE_EMAIL_CONFIRMADO]
  );
  return u ?? null;
}

async function admin() {
  const session = await getSession();
  return session?.tipo === "admin" ? session : null;
}

export type ResultadoCompartilhamento = {
  ganhou: number;
  /** por que não ganhou (só pra quem participa); undefined = ganhou ou não participa */
  motivo?: "email" | "bloqueado" | "limite_dia" | "limite_mes" | "ja_ganhou";
};

/** Chamado quando a pessoa toca em "Compartilhar vaga". 1 moeda por vaga (uma única vez),
 * no máximo 3 por dia (cada uma de uma vaga diferente) e 20 por mês. Silencioso pra quem não participa (visitante). */
export async function registrarCompartilhamentoVaga(vagaId: string): Promise<ResultadoCompartilhamento> {
  if (!/^[0-9a-f-]{36}$/i.test(vagaId)) return { ganhou: 0 };
  const u = await participante();
  if (!u) return { ganhou: 0 };
  if (u.moedas_bloqueado) return { ganhou: 0, motivo: "bloqueado" };
  if (!u.email_verificado) return { ganhou: 0, motivo: "email" };

  const vaga = await queryOne(`SELECT id FROM vagas_profissionais WHERE id = $1`, [vagaId]);
  if (!vaga) return { ganhou: 0 };

  const ja = await queryOne(`SELECT 1 FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'compartilhar_vaga' AND ref_texto = $2`, [u.id, vagaId]);
  if (ja) return { ganhou: 0, motivo: "ja_ganhou" };

  const uso = await queryOne<{ dia: string; mes: string }>(
    `SELECT count(*) FILTER (WHERE dia = (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS dia,
            count(*) FILTER (WHERE dia >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date) AS mes
       FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'compartilhar_vaga'`,
    [u.id]
  );
  if (Number(uso?.dia ?? 0) >= LIMITES.vagasPorDia) return { ganhou: 0, motivo: "limite_dia" };
  if (Number(uso?.mes ?? 0) >= LIMITES.vagasPorMes) return { ganhou: 0, motivo: "limite_mes" };

  const r = await queryOne<{ id: string }>(
    `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto)
     VALUES ($1, 'compartilhar_vaga', $2, $3) ON CONFLICT DO NOTHING RETURNING id`,
    [u.id, MOEDAS.compartilharVaga, vagaId]
  );
  return { ganhou: r ? MOEDAS.compartilharVaga : 0 };
}

/** Envia o link de um post do Instagram pra análise (fica pendente até o admin aprovar). */
export async function enviarPostInstagram(_prev: MoedasActionState, formData: FormData): Promise<MoedasActionState> {
  const u = await participante();
  if (!u) return { error: "Entre na sua conta para enviar um post." };
  if (u.moedas_bloqueado) return { error: "Sua participação nas moedas está suspensa. Fale com contato@getfesta.com.br." };
  if (!u.email_verificado) return { error: "Confirme o e-mail da sua conta para ganhar moedas." };

  const link = normalizarLinkInstagram(String(formData.get("link") ?? ""));
  if (!link) return { error: "Cole o link de um post, reel ou vídeo do Instagram (instagram.com/p/… ou /reel/…)." };

  const semana = await queryOne<{ n: string }>(
    `SELECT count(*) AS n FROM moedas_lancamentos
      WHERE usuario_id = $1 AND tipo = 'post_instagram' AND status IN ('pendente','aprovado') AND criado_em > now() - interval '7 days'`,
    [u.id]
  );
  if (Number(semana?.n ?? 0) >= LIMITES.postsPorSemana) {
    return { error: `Você já enviou ${LIMITES.postsPorSemana} posts nos últimos 7 dias. Tente de novo depois.` };
  }

  const r = await queryOne<{ id: string }>(
    `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, status, ref_texto)
     VALUES ($1, 'post_instagram', $2, 'pendente', $3) ON CONFLICT DO NOTHING RETURNING id`,
    [u.id, MOEDAS.postInstagram, link]
  );
  if (!r) return { error: "Esse post já foi enviado." };

  revalidatePath("/moedas");
  return { success: "Post enviado! Nossa equipe analisa em até 2 dias úteis e as moedas entram quando for aprovado." };
}

// -------------------- admin --------------------

export async function aprovarPostInstagram(formData: FormData) {
  if (!(await admin())) return;
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await query(
    `UPDATE moedas_lancamentos SET status = 'aprovado', liberar_em = now()
      WHERE id = $1 AND tipo = 'post_instagram' AND status = 'pendente'`,
    [id]
  );
  revalidatePath("/admin/moedas");
}

export async function recusarPostInstagram(formData: FormData) {
  if (!(await admin())) return;
  const id = String(formData.get("id") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim().slice(0, 200) || "Post não atende às regras";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await query(
    `UPDATE moedas_lancamentos SET status = 'recusado', observacao = $2
      WHERE id = $1 AND tipo = 'post_instagram' AND status = 'pendente'`,
    [id, motivo]
  );
  revalidatePath("/admin/moedas");
}

/** Post apagado ou fraude depois de aprovado: tira as moedas com um lançamento negativo. */
export async function estornarPostInstagram(formData: FormData) {
  if (!(await admin())) return;
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const l = await queryOne<{ usuario_id: string }>(
    `UPDATE moedas_lancamentos SET status = 'estornado', observacao = 'Estornado pela equipe'
      WHERE id = $1 AND tipo = 'post_instagram' AND status = 'aprovado' RETURNING usuario_id`,
    [id]
  );
  if (l) revalidatePath("/admin/moedas");
}

export async function ajustarMoedas(formData: FormData) {
  if (!(await admin())) return;
  const usuarioId = String(formData.get("usuarioId") ?? "");
  const pontos = Math.trunc(Number(formData.get("pontos")));
  const motivo = String(formData.get("motivo") ?? "").trim().slice(0, 200);
  if (!/^[0-9a-f-]{36}$/i.test(usuarioId) || !Number.isFinite(pontos) || pontos === 0 || Math.abs(pontos) > 500 || !motivo) return;
  await query(
    `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, observacao) VALUES ($1, $2, $3, $4)`,
    [usuarioId, pontos > 0 ? "ajuste" : "estorno", pontos, motivo]
  );
  revalidatePath("/admin/moedas");
}

export async function alternarBloqueioMoedas(formData: FormData) {
  if (!(await admin())) return;
  const usuarioId = String(formData.get("usuarioId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(usuarioId)) return;
  await query(`UPDATE usuarios SET moedas_bloqueado = NOT moedas_bloqueado WHERE id = $1`, [usuarioId]);
  revalidatePath("/admin/moedas");
}

const ultimoReenvio = new Map<string, number>();

/** Reenvia o e-mail de confirmação (só pro próprio e-mail da conta, no máx. 1 a cada 2 minutos). */
export async function reenviarConfirmacaoEmail(): Promise<MoedasActionState> {
  const session = await getSession();
  if (!session) return { error: "Entre na sua conta." };
  const agora = Date.now();
  if (agora - (ultimoReenvio.get(session.usuarioId) ?? 0) < 120_000) {
    return { error: "Aguarde 2 minutos para pedir outro e-mail e confira também a caixa de spam." };
  }
  const u = await queryOne<{ email: string | null; email_verificado: boolean; nome: string | null }>(
    `SELECT u.email, u.email_verificado, COALESCE(e.nome_fantasia, p.nome, c.nome) AS nome
       FROM usuarios u
       LEFT JOIN empresas e ON e.usuario_id = u.id
       LEFT JOIN profissionais p ON p.usuario_id = u.id
       LEFT JOIN clientes c ON c.usuario_id = u.id
      WHERE u.id = $1`,
    [session.usuarioId]
  );
  if (!u?.email) return { error: "Sua conta não tem e-mail cadastrado." };
  if (u.email_verificado) return { success: "Seu e-mail já está confirmado." };
  ultimoReenvio.set(session.usuarioId, agora);
  const link = `${getAppUrl()}/api/verificar-email?token=${buildEmailVerificationToken(session.usuarioId)}`;
  const { subject, html } = buildConfirmacaoCadastroEmail(u.nome ?? "", link);
  await sendEmail({ to: u.email, subject, html });
  return { success: "Enviamos um novo e-mail de confirmação. Confira a caixa de entrada e o spam." };
}

// ---- moedas do blog: ler (60 s + rolar) e compartilhar ----

export type EstadoLeitura = "ok" | "nao_participa" | "ja_ganhou" | "limite" | "email" | "bloqueado";

const SEGREDO = process.env.SESSION_SECRET ?? "dev-secret-change-me";
const assinarLeitura = (usuarioId: string, slug: string, ts: number) =>
  crypto.createHmac("sha256", SEGREDO).update(`leitura|${usuarioId}|${slug}|${ts}`).digest("base64url");

/** Soma uma moeda de blog respeitando "uma vez por artigo" e os tetos diário e mensal. */
async function pontuarArtigo(usuarioId: string, tipo: "ler_artigo" | "compartilhar_artigo", slug: string, pontos: number): Promise<{ ganhou: number; motivo?: "ja_ganhou" | "limite" }> {
  const ja = await queryOne(`SELECT 1 FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = $2 AND ref_texto = $3`, [usuarioId, tipo, slug]);
  if (ja) return { ganhou: 0, motivo: "ja_ganhou" };
  const uso = await queryOne<{ dia: string; mes: string }>(
    `SELECT count(*) FILTER (WHERE dia = (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS dia,
            count(*) FILTER (WHERE dia >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date) AS mes
       FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo IN ('ler_artigo','compartilhar_artigo')`,
    [usuarioId]
  );
  if (Number(uso?.dia ?? 0) >= LIMITES.artigosPorDia || Number(uso?.mes ?? 0) >= LIMITES.artigosPorMes) return { ganhou: 0, motivo: "limite" };
  const r = await queryOne<{ id: string }>(
    `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id`,
    [usuarioId, tipo, pontos, slug]
  );
  return r ? { ganhou: pontos } : { ganhou: 0, motivo: "ja_ganhou" };
}

/** Abre a leitura: o servidor anota a hora de início (assinada) e só aceita a moeda depois de 60 segundos reais. */
export async function iniciarLeituraArtigo(slug: string): Promise<{ estado: EstadoLeitura; token?: string }> {
  if (!getArtigo(slug)) return { estado: "nao_participa" };
  const u = await participante();
  if (!u) return { estado: "nao_participa" };
  if (u.moedas_bloqueado) return { estado: "bloqueado" };
  if (!u.email_verificado) return { estado: "email" };
  const ja = await queryOne(`SELECT 1 FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'ler_artigo' AND ref_texto = $2`, [u.id, slug]);
  if (ja) return { estado: "ja_ganhou" };
  const ts = Date.now();
  return { estado: "ok", token: `${ts}.${assinarLeitura(u.id, slug, ts)}` };
}

/** Fecha a leitura: confere a assinatura, o tempo decorrido e a rolagem informada. */
export async function concluirLeituraArtigo(slug: string, token: string, rolagem: number): Promise<ResultadoCompartilhamento & { limite?: boolean }> {
  if (!getArtigo(slug)) return { ganhou: 0 };
  const u = await participante();
  if (!u || u.moedas_bloqueado || !u.email_verificado) return { ganhou: 0 };
  const [tsTxt, sig] = String(token).split(".");
  const ts = Number(tsTxt);
  if (!ts || !sig) return { ganhou: 0 };
  const esperado = assinarLeitura(u.id, slug, ts);
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ganhou: 0 };
  const decorrido = Date.now() - ts;
  if (decorrido < (LIMITES.leituraSegundos - 2) * 1000 || decorrido > 3 * 3600 * 1000) return { ganhou: 0 };
  if (!(rolagem >= LIMITES.leituraRolagemMinima)) return { ganhou: 0 };
  const r = await pontuarArtigo(u.id, "ler_artigo", slug, MOEDAS.lerArtigo);
  return { ganhou: r.ganhou, limite: r.motivo === "limite" };
}

/** Compartilhou um artigo pelo WhatsApp: 1 moeda por artigo, uma única vez. */
export async function registrarCompartilhamentoArtigo(slug: string): Promise<ResultadoCompartilhamento & { limite?: boolean }> {
  if (!getArtigo(slug)) return { ganhou: 0 };
  const u = await participante();
  if (!u) return { ganhou: 0 };
  if (u.moedas_bloqueado) return { ganhou: 0, motivo: "bloqueado" };
  if (!u.email_verificado) return { ganhou: 0, motivo: "email" };
  const r = await pontuarArtigo(u.id, "compartilhar_artigo", slug, MOEDAS.compartilharArtigo);
  return { ganhou: r.ganhou, motivo: r.motivo === "ja_ganhou" ? "ja_ganhou" : undefined, limite: r.motivo === "limite" };
}
