"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  CATEGORIAS_CONTRATO,
  DADOS_VAZIOS,
  categoriaValida,
  clausulasDoModelo,
  novoIdClausula,
  type Clausula,
} from "@/lib/contratos";
import { getUsoContratos, getContratoPorToken } from "@/lib/data/contratos";
import { headers } from "next/headers";
import { cpfValido, emailValido, hashCodigo, hashDoContrato, novoCodigo, novoTokenAssinatura, soDigitos, VALIDADE_LINK_DIAS, type AceiteEmpresaContrato, type AssinaturaContrato } from "@/lib/assinatura";
import { temSessaoAssinatura } from "@/lib/assinatura-sessao";
import { emailShell, sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/site-url";

export type ContratoActionState = { error?: string; ok?: boolean } | undefined;

async function sessaoEmpresa() {
  const s = await getSession();
  return s && s.tipo === "empresa" ? s : null;
}

const texto = (max: number) => z.string().trim().max(max);

// ---- dados da empresa que entram nos contratos ----
const dadosEmpresaSchema = z.object({
  endereco: texto(300),
  representante: texto(120),
  pagamentoInfo: texto(400),
  foro: texto(120),
  instagram: texto(100),
  site: texto(150),
  telefone: texto(20),
});

export async function salvarDadosEmpresaContrato(
  _prev: ContratoActionState,
  formData: FormData
): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = dadosEmpresaSchema.safeParse({
    endereco: formData.get("endereco") ?? "",
    representante: formData.get("representante") ?? "",
    pagamentoInfo: formData.get("pagamentoInfo") ?? "",
    foro: formData.get("foro") ?? "",
    instagram: formData.get("instagram") ?? "",
    site: formData.get("site") ?? "",
    telefone: formData.get("telefone") ?? "",
  });
  if (!parsed.success) return { error: "Algum campo passou do tamanho permitido." };
  const d = parsed.data;
  await query(
    `INSERT INTO contrato_empresa_dados (empresa_id, endereco, representante, pagamento_info, foro, instagram, site, telefone, atualizado_em)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now())
     ON CONFLICT (empresa_id) DO UPDATE
       SET endereco = EXCLUDED.endereco, representante = EXCLUDED.representante,
           pagamento_info = EXCLUDED.pagamento_info, foro = EXCLUDED.foro,
           instagram = EXCLUDED.instagram, site = EXCLUDED.site, telefone = EXCLUDED.telefone, atualizado_em = now()`,
    [session.usuarioId, d.endereco || null, d.representante || null, d.pagamentoInfo || null, d.foro || null, d.instagram || null, d.site || null, d.telefone || null]
  );
  revalidatePath("/painel/contratos");
  revalidatePath("/painel/propostas");
  return { ok: true };
}

// ---- criar contrato a partir de um modelo ----
export async function criarContrato(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");

  const uso = await getUsoContratos(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/contratos?limite=1");

  const modelo = String(formData.get("modelo") ?? "generico");
  let categoria = "generico" as keyof typeof CATEGORIAS_CONTRATO;
  let clausulas: Clausula[];
  let titulo: string;

  if (modelo.startsWith("meu:")) {
    const salvo = await queryOne<{ nome: string; categoria: string; clausulas: Clausula[] }>(
      `SELECT nome, categoria, clausulas FROM contrato_modelos WHERE id = $1 AND empresa_id = $2`,
      [modelo.slice(4), session.usuarioId]
    );
    if (!salvo) redirect("/painel/contratos");
    categoria = categoriaValida(salvo.categoria) ? salvo.categoria : "generico";
    clausulas = salvo.clausulas.map((c) => ({ ...c, id: novoIdClausula() }));
    titulo = salvo.nome;
  } else {
    categoria = categoriaValida(modelo) ? modelo : "generico";
    clausulas = clausulasDoModelo(categoria);
    titulo = `${CATEGORIAS_CONTRATO[categoria].nome} (novo)`;
  }

  const novo = await queryOne<{ id: string }>(
    `INSERT INTO contratos (empresa_id, titulo, categoria, dados, clausulas) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [session.usuarioId, titulo, categoria, JSON.stringify(DADOS_VAZIOS), JSON.stringify(clausulas)]
  );
  revalidatePath("/painel/contratos");
  redirect(`/painel/contratos/${novo!.id}`);
}

// ---- salvar edição ----
const dadosSchema = z.object({
  clienteNome: texto(180),
  clienteCpf: texto(20),
  clienteWhatsapp: texto(30),
  clienteEmail: texto(160),
  clienteEndereco: texto(300),
  dataEvento: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  horaInicio: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
  horaFim: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
  convidados: texto(10),
  localEvento: texto(300),
  servicos: texto(1500),
  valorTotal: texto(20),
  sinal: texto(20),
  sinalPrazo: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  restantePrazo: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
});

const salvarSchema = z.object({
  titulo: texto(180).min(1, "Dê um nome ao contrato."),
  dados: dadosSchema,
  clausulas: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        titulo: texto(120),
        texto: z.string().max(6000),
      })
    )
    .max(40),
});

/** Grava o aceite eletrônico da empresa (Contratada): data, hora, IP e representante. Vale para o texto que o
 * cliente vai assinar: é refeito a cada envio e a cada alteração enquanto o link está ativo. */
async function registrarAceiteEmpresa(contratoId: string, empresaId: string) {
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  const ip = ((xff ? xff.split(",")[0].trim() : h.get("x-real-ip")) || null)?.slice(0, 64) ?? null;
  const dono = await queryOne<{ representante: string | null }>(`SELECT representante FROM contrato_empresa_dados WHERE empresa_id = $1`, [empresaId]);
  const aceite: AceiteEmpresaContrato = { em: new Date().toISOString(), ip, representante: dono?.representante?.trim() || null };
  await query(`UPDATE contratos SET aceite_empresa = $3 WHERE id = $1 AND empresa_id = $2 AND assinado_em IS NULL`, [contratoId, empresaId, JSON.stringify(aceite)]);
}

export async function salvarContrato(id: string, payload: unknown): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = salvarSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const r = await queryOne<{ id: string; token_assinatura: string | null }>(
    `UPDATE contratos SET titulo = $3, dados = $4, clausulas = $5, atualizado_em = now()
      WHERE id = $1 AND empresa_id = $2 AND assinado_em IS NULL RETURNING id, token_assinatura`,
    [id, session.usuarioId, parsed.data.titulo, JSON.stringify(parsed.data.dados), JSON.stringify(parsed.data.clausulas)]
  );
  if (!r) return { error: "Contrato não encontrado ou já assinado (contrato assinado não pode mais ser alterado)." };
  // link de assinatura ativo: o aceite da empresa acompanha a versão que o cliente vai ver
  if (r.token_assinatura) await registrarAceiteEmpresa(r.id, session.usuarioId);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

const STATUS_OK = ["rascunho", "enviado", "assinado"];

export async function mudarStatusContrato(id: string, status: string): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  if (!STATUS_OK.includes(status)) return { error: "Status inválido." };
  await query(`UPDATE contratos SET status = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2 AND assinado_em IS NULL`, [id, session.usuarioId, status]);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

export async function excluirContrato(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  await query(`DELETE FROM contratos WHERE id = $1 AND empresa_id = $2 AND assinado_em IS NULL`, [String(formData.get("id") ?? ""), session.usuarioId]);
  revalidatePath("/painel/contratos");
  redirect("/painel/contratos");
}

// ---- meus modelos ----
export async function salvarComoModelo(id: string, nome: string): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const limpo = nome.trim().slice(0, 120);
  if (!limpo) return { error: "Dê um nome ao modelo." };
  const c = await queryOne<{ categoria: string; clausulas: Clausula[] }>(
    `SELECT categoria, clausulas FROM contratos WHERE id = $1 AND empresa_id = $2`,
    [id, session.usuarioId]
  );
  if (!c) return { error: "Contrato não encontrado." };
  const total = await queryOne<{ n: string }>(`SELECT count(*)::text AS n FROM contrato_modelos WHERE empresa_id = $1`, [session.usuarioId]);
  if (Number(total?.n ?? 0) >= 20) return { error: "Você já tem 20 modelos salvos. Exclua algum para salvar outro." };
  await query(`INSERT INTO contrato_modelos (empresa_id, nome, categoria, clausulas) VALUES ($1,$2,$3,$4)`, [
    session.usuarioId,
    limpo,
    c.categoria,
    JSON.stringify(c.clausulas),
  ]);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

export async function excluirModelo(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  await query(`DELETE FROM contrato_modelos WHERE id = $1 AND empresa_id = $2`, [String(formData.get("id") ?? ""), session.usuarioId]);
  revalidatePath("/painel/contratos");
}

// ---- assinatura online ----

/** Gera (ou devolve) o link de assinatura do contrato e marca como enviado. */
export async function gerarLinkAssinatura(id: string): Promise<{ error?: string; url?: string }> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const c = await queryOne<{ token_assinatura: string | null; assinado_em: Date | null; dados: { clienteNome?: string; clienteCpf?: string; clienteWhatsapp?: string; clienteEmail?: string } }>(
    `SELECT token_assinatura, assinado_em, dados FROM contratos WHERE id = $1 AND empresa_id = $2`,
    [id, session.usuarioId]
  );
  if (!c) return { error: "Contrato não encontrado." };
  if (c.assinado_em) return { error: "Esse contrato já foi assinado." };
  if (!c.dados?.clienteNome?.trim()) return { error: "Preencha o nome do cliente antes de gerar o link." };
  if (!cpfValido(c.dados.clienteCpf ?? "")) return { error: "Preencha um CPF válido do cliente: ele é usado para o cliente confirmar que é a pessoa certa." };
  if (soDigitos(c.dados.clienteWhatsapp ?? "").length < 10 && !emailValido(c.dados.clienteEmail ?? ""))
    return { error: "Preencha o WhatsApp ou o e-mail do cliente: é para lá que enviamos o código de confirmação." };
  let token = c.token_assinatura;
  if (token) {
    // reenviar renova a validade do link
    await query(`UPDATE contratos SET token_expira_em = now() + ($3 || ' days')::interval WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, String(VALIDADE_LINK_DIAS)]);
  } else {
    token = novoTokenAssinatura();
    await query(
      `UPDATE contratos SET token_assinatura = $3, token_expira_em = now() + ($4 || ' days')::interval, status = CASE WHEN status = 'rascunho' THEN 'enviado' ELSE status END, atualizado_em = now()
        WHERE id = $1 AND empresa_id = $2`,
      [id, session.usuarioId, token, String(VALIDADE_LINK_DIAS)]
    );
  }
  await registrarAceiteEmpresa(id, session.usuarioId);
  revalidatePath("/painel/contratos");
  return { url: `${SITE_URL}/assinar/${token}` };
}

/** Desativa o link (o contrato volta a poder ser editado; um novo link pode ser gerado depois). */
export async function cancelarLinkAssinatura(id: string): Promise<ContratoActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  await query(`UPDATE contratos SET token_assinatura = NULL, atualizado_em = now() WHERE id = $1 AND empresa_id = $2 AND assinado_em IS NULL`, [id, session.usuarioId]);
  revalidatePath("/painel/contratos");
  return { ok: true };
}

export type AssinarState = { error?: string; ok?: boolean; nome?: string } | undefined;

/** O cliente assina pelo link: grava as evidências e trava o contrato. */
export async function assinarContrato(token: string, _prev: AssinarState, formData: FormData): Promise<AssinarState> {
  const nome = String(formData.get("nome") ?? "").trim().replace(/\s+/g, " ");
  // devolve o que a pessoa digitou: o React limpa o formulário depois da ação
  const volta = { nome };
  if (formData.get("aceite") !== "on") return { ...volta, error: "Marque a caixa confirmando que leu e concorda." };
  if (nome.length < 5 || !nome.includes(" ")) return { ...volta, error: "Digite seu nome completo." };

  const achado = await getContratoPorToken(token);
  if (!achado) return { ...volta, error: "Link inválido ou desativado. Peça um novo link à empresa." };
  const { contrato, empresa } = achado;
  if (contrato.assinadoEm) return { ok: true };
  // só assina quem confirmou o código e o CPF (sessão curta)
  if (!(await temSessaoAssinatura(contrato.id))) return { ...volta, error: "Sua confirmação expirou. Atualize a página e confirme o código de novo." };
  const cpf = soDigitos(contrato.dados.clienteCpf);

  const h = await headers();
  const xff = h.get("x-forwarded-for");
  const ip = ((xff ? xff.split(",")[0].trim() : h.get("x-real-ip")) || null)?.slice(0, 64) ?? null;
  const ultimoCodigo = await queryOne<{ canal: string }>(
    `SELECT canal FROM contrato_codigos WHERE contrato_id = $1 AND usado_em IS NOT NULL ORDER BY usado_em DESC LIMIT 1`,
    [contrato.id]
  );
  const canal = ultimoCodigo && ["whatsapp", "email", "manual"].includes(ultimoCodigo.canal) ? (ultimoCodigo.canal as AssinaturaContrato["canal"]) : undefined;
  const evidencia: AssinaturaContrato = {
    canal,
    nome: nome.slice(0, 180),
    cpf,
    ip,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    hash: hashDoContrato({ titulo: contrato.titulo, dados: contrato.dados, clausulas: contrato.clausulas, cnpj: empresa.cnpj }),
  };

  const gravou = await queryOne<{ id: string }>(
    `UPDATE contratos SET assinado_em = now(), assinatura = $2, status = 'assinado', atualizado_em = now()
      WHERE id = $1 AND assinado_em IS NULL RETURNING id`,
    [contrato.id, JSON.stringify(evidencia)]
  );
  if (!gravou) return { ok: true };
  await query(`INSERT INTO contrato_eventos (contrato_id, tipo, ip) VALUES ($1,'assinado',$2)`, [contrato.id, ip]);

  // avisa a empresa (se o e-mail falhar, a assinatura continua valendo)
  try {
    const dono = await queryOne<{ email: string | null }>(`SELECT email FROM usuarios WHERE id = $1`, [contrato.empresaId]);
    if (dono?.email) {
      await sendEmail({
        to: dono.email,
        subject: `${evidencia.nome} assinou o contrato`,
        html: emailShell({
          preheader: "Seu contrato foi assinado online.",
          heading: "Contrato assinado",
          bodyHtml: `<p style="margin:0 0 12px;"><b>${evidencia.nome.replace(/</g, "&lt;")}</b> assinou o contrato <b>${contrato.titulo.replace(/</g, "&lt;")}</b>. O PDF com a folha de assinatura já está disponível no seu painel.</p>`,
          ctaLabel: "Abrir o contrato",
          ctaUrl: `${SITE_URL}/painel/contratos/${contrato.id}`,
          footerNote: "A assinatura fica registrada com data, hora e IP.",
        }),
      });
    }
  } catch {
    /* ignora */
  }
  revalidatePath("/painel/contratos");
  revalidatePath(`/assinar/${token}`);
  return { ok: true };
}

/** A empresa gera um código e repassa ao cliente por conta própria (plano B se o envio automático falhar). */
export async function gerarCodigoManual(id: string): Promise<{ error?: string; codigo?: string }> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const c = await queryOne<{ token_assinatura: string | null; assinado_em: Date | null }>(
    `SELECT token_assinatura, assinado_em FROM contratos WHERE id = $1 AND empresa_id = $2`,
    [id, session.usuarioId]
  );
  if (!c) return { error: "Contrato não encontrado." };
  if (c.assinado_em) return { error: "Esse contrato já foi assinado." };
  if (!c.token_assinatura) return { error: "Gere o link de assinatura primeiro." };
  const codigo = novoCodigo();
  await query(`UPDATE contrato_codigos SET usado_em = now() WHERE contrato_id = $1 AND usado_em IS NULL`, [id]);
  await query(`INSERT INTO contrato_codigos (contrato_id, codigo_hash, canal, expira_em) VALUES ($1,$2,'manual', now() + interval '24 hours')`, [id, hashCodigo(id, codigo)]);
  return { codigo };
}
