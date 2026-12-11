"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, queryOne, pool } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import {
  atualizarBannerHeroSchema,
  atualizarBannerSchema,
  atualizarProdutoAfiliadoSchema,
  criarAdminSchema,
  criarBannerHeroSchema,
  criarBannerSchema,
  criarEmpresaManualSchema,
  criarPlanoPeriodoSchema,
  criarProdutoAfiliadoSchema,
  marcarAssinaturaPagaSchema,
  trocarPlanoManualSchema,
} from "@/lib/validators";
import { gerarSlugUnicoEmpresa, gerarSlugUnicoProdutoAfiliado, gerarSlugUnicoProfissional } from "@/lib/slug";
import { sendEmail } from "@/lib/email";
import { validarCnpjDaEmpresa } from "@/lib/cnpj-validacao";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") return null;
  return session;
}

export type BannerActionState = { error?: string; success?: boolean } | undefined;

export async function criarBanner(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarBannerSchema.safeParse({
    categoriaId: formData.get("categoriaId"),
    empresaId: formData.get("empresaId"),
    inicioEm: formData.get("inicioEm"),
    fimEm: formData.get("fimEm"),
    valorPago: formData.get("valorPago"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const proximaOrdem = await queryOne<{ max: number | null }>(`SELECT max(ordem) AS max FROM banners_categoria`);

  await query(
    `INSERT INTO banners_categoria (categoria_id, empresa_id, inicio_em, fim_em, valor_pago, ativo, ordem)
     VALUES ($1,$2,$3,$4,$5,true,$6)`,
    [
      parsed.data.categoriaId,
      parsed.data.empresaId,
      parsed.data.inicioEm,
      parsed.data.fimEm,
      parsed.data.valorPago,
      (proximaOrdem?.max ?? -1) + 1,
    ]
  );

  revalidatePath("/admin/banners");
  revalidatePath("/");
  redirect("/admin/banners");
}

export async function atualizarBanner(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = atualizarBannerSchema.safeParse({
    id: formData.get("id"),
    categoriaId: formData.get("categoriaId"),
    empresaId: formData.get("empresaId"),
    inicioEm: formData.get("inicioEm"),
    fimEm: formData.get("fimEm"),
    valorPago: formData.get("valorPago"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  await query(
    `UPDATE banners_categoria
     SET categoria_id = $1, empresa_id = $2, inicio_em = $3, fim_em = $4, valor_pago = $5
     WHERE id = $6`,
    [
      parsed.data.categoriaId,
      parsed.data.empresaId,
      parsed.data.inicioEm,
      parsed.data.fimEm,
      parsed.data.valorPago,
      parsed.data.id,
    ]
  );

  revalidatePath("/admin/banners");
  revalidatePath("/");
  redirect("/admin/banners");
}

export type SimpleActionResult = { error?: string; ok?: boolean };

export async function alternarBannerAtivo(bannerId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE banners_categoria SET ativo = NOT ativo WHERE id = $1`, [bannerId]);
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}

export async function removerBanner(bannerId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`DELETE FROM banners_categoria WHERE id = $1`, [bannerId]);
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}

// ---------------------------------------------------------------------
// BANNER PRINCIPAL (HERO) — 100% administrado, independente de empresa
// ---------------------------------------------------------------------

export async function criarBannerHero(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarBannerHeroSchema.safeParse({
    empresaId: formData.get("empresaId") || undefined,
    titulo: formData.get("titulo"),
    texto: formData.get("texto") || undefined,
    botaoLabel: formData.get("botaoLabel") || undefined,
    botaoUrl: formData.get("botaoUrl") || undefined,
    botao2Label: formData.get("botao2Label") || undefined,
    botao2Url: formData.get("botao2Url") || undefined,
    imagemFundo: formData.get("imagemFundo"),
    imagemFundoMobile: formData.get("imagemFundoMobile") || undefined,
    regiaoAlvo: formData.get("regiaoAlvo") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const proximaOrdem = await queryOne<{ max: number | null }>(`SELECT max(ordem) AS max FROM banners_hero`);

  await query(
    `INSERT INTO banners_hero (empresa_id, titulo, texto, botao_label, botao_url, botao2_label, botao2_url, imagem_fundo, imagem_fundo_mobile, regiao_alvo, ativo, ordem)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11)`,
    [
      parsed.data.empresaId ?? null,
      parsed.data.titulo,
      parsed.data.texto ?? null,
      parsed.data.botaoLabel ?? null,
      parsed.data.botaoUrl ?? null,
      parsed.data.botao2Label ?? null,
      parsed.data.botao2Url ?? null,
      parsed.data.imagemFundo,
      parsed.data.imagemFundoMobile ?? null,
      parsed.data.regiaoAlvo ?? null,
      (proximaOrdem?.max ?? -1) + 1,
    ]
  );

  revalidatePath("/admin/hero");
  revalidatePath("/");
  redirect("/admin/hero");
}

export async function atualizarBannerHero(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = atualizarBannerHeroSchema.safeParse({
    id: formData.get("id"),
    empresaId: formData.get("empresaId") || undefined,
    titulo: formData.get("titulo"),
    texto: formData.get("texto") || undefined,
    botaoLabel: formData.get("botaoLabel") || undefined,
    botaoUrl: formData.get("botaoUrl") || undefined,
    botao2Label: formData.get("botao2Label") || undefined,
    botao2Url: formData.get("botao2Url") || undefined,
    imagemFundo: formData.get("imagemFundo"),
    imagemFundoMobile: formData.get("imagemFundoMobile") || undefined,
    regiaoAlvo: formData.get("regiaoAlvo") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  await query(
    `UPDATE banners_hero
     SET empresa_id = $1, titulo = $2, texto = $3, botao_label = $4, botao_url = $5, botao2_label = $6, botao2_url = $7,
         imagem_fundo = $8, imagem_fundo_mobile = $9, regiao_alvo = $10
     WHERE id = $11`,
    [
      parsed.data.empresaId ?? null,
      parsed.data.titulo,
      parsed.data.texto ?? null,
      parsed.data.botaoLabel ?? null,
      parsed.data.botaoUrl ?? null,
      parsed.data.botao2Label ?? null,
      parsed.data.botao2Url ?? null,
      parsed.data.imagemFundo,
      parsed.data.imagemFundoMobile ?? null,
      parsed.data.regiaoAlvo ?? null,
      parsed.data.id,
    ]
  );

  revalidatePath("/admin/hero");
  revalidatePath("/");
  redirect("/admin/hero");
}

export async function alternarBannerHeroAtivo(bannerId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE banners_hero SET ativo = NOT ativo WHERE id = $1`, [bannerId]);
  revalidatePath("/admin/hero");
  revalidatePath("/");
  return { ok: true };
}

export async function removerBannerHero(bannerId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`DELETE FROM banners_hero WHERE id = $1`, [bannerId]);
  revalidatePath("/admin/hero");
  revalidatePath("/");
  return { ok: true };
}

export async function moverBannerHero(bannerId: string, direcao: "cima" | "baixo"): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const atual = await queryOne<{ id: string; ordem: number }>(`SELECT id, ordem FROM banners_hero WHERE id = $1`, [
    bannerId,
  ]);
  if (!atual) return { error: "Banner não encontrado." };

  const vizinho = await queryOne<{ id: string; ordem: number }>(
    direcao === "cima"
      ? `SELECT id, ordem FROM banners_hero WHERE ordem < $1 ORDER BY ordem DESC LIMIT 1`
      : `SELECT id, ordem FROM banners_hero WHERE ordem > $1 ORDER BY ordem ASC LIMIT 1`,
    [atual.ordem]
  );
  if (!vizinho) return { ok: true };

  await query(`UPDATE banners_hero SET ordem = $1 WHERE id = $2`, [vizinho.ordem, atual.id]);
  await query(`UPDATE banners_hero SET ordem = $1 WHERE id = $2`, [atual.ordem, vizinho.id]);

  revalidatePath("/admin/hero");
  revalidatePath("/");
  return { ok: true };
}

// ---------------------------------------------------------------------
// EMPRESAS — curadoria (selo, destaque) e remoção
// ---------------------------------------------------------------------

export async function alternarSeloVerificado(empresaId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const atual = await queryOne<{ selo_verificado: boolean; logo_url: string | null }>(
    `SELECT selo_verificado, logo_url FROM empresas WHERE usuario_id = $1`,
    [empresaId]
  );
  if (!atual) return { error: "Empresa não encontrada." };
  // regra: sem logo não há selo de verificado
  if (!atual.selo_verificado && !atual.logo_url) return { error: "Esta empresa não tem logo, então não pode receber o selo de verificado." };
  await query(`UPDATE empresas SET selo_verificado = NOT selo_verificado WHERE usuario_id = $1`, [empresaId]);
  revalidatePath("/admin/empresas");
  revalidatePath(`/empresa/${empresaId}`);
  return { ok: true };
}

export async function alternarAprovadaDestaque(empresaId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE empresas SET aprovada_para_destaque = NOT aprovada_para_destaque WHERE usuario_id = $1`, [
    empresaId,
  ]);
  revalidatePath("/admin/empresas");
  revalidatePath("/");
  revalidatePath(`/empresa/${empresaId}`);
  return { ok: true };
}

export async function alternarAprovadaDestaqueProfissional(profissionalId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE profissionais SET aprovada_para_destaque = NOT aprovada_para_destaque WHERE usuario_id = $1`, [
    profissionalId,
  ]);
  revalidatePath("/admin/profissionais");
  revalidatePath("/painel/vagas");
  return { ok: true };
}

/** Troca manualmente o plano do profissional (Grátis/Light/Premium) - ate o
 * Mercado Pago estar integrado, essa e a unica forma de ativar um plano
 * pago. Mesma logica de trocarPlanoManualAdmin (generica, so muda o usuario_id
 * apontado), so com os revalidatePath certos pro lado do profissional. Sem
 * fim_em (indefinido) porque o admin controla manualmente quando revogar. */
export async function trocarPlanoProfissionalAdmin(profissionalId: string, planoId: number): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = trocarPlanoManualSchema.safeParse({ empresaId: profissionalId, planoId });
  if (!parsed.success) return { error: "Dados inválidos." };

  await query(`INSERT INTO assinaturas (usuario_id, plano_id, status) VALUES ($1, $2, 'ativa')`, [
    parsed.data.empresaId,
    parsed.data.planoId,
  ]);

  revalidatePath("/admin/profissionais");
  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Apaga o profissional e tudo que depende dele. A maioria das tabelas
 * (categorias, galeria, avaliacoes, vinculo, google agenda, disponibilidade,
 * candidaturas) referencia profissionais com ON DELETE CASCADE, mas
 * vagas_profissionais.profissional_selecionado_id, conversas.profissional_id
 * e assinaturas.usuario_id (plano manual concedido pelo admin, se houver) nao
 * tem cascade - precisa limpar essas antes do DELETE FROM usuarios. */
export async function removerProfissional(profissionalId: string): Promise<SimpleActionResult> {
  return removerProfissionaisEmLote([profissionalId]);
}

/** Mesma logica de removerProfissional, mas apagando varios de uma vez numa
 * unica transacao (usado pelo bulk-delete de /admin/profissionais). */
export async function removerProfissionaisEmLote(profissionalIds: string[]): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };
  if (profissionalIds.length === 0) return { error: "Nenhum profissional selecionado." };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE vagas_profissionais SET profissional_selecionado_id = NULL WHERE profissional_selecionado_id = ANY($1::uuid[])`,
      [profissionalIds]
    );
    await client.query(`DELETE FROM conversas WHERE profissional_id = ANY($1::uuid[])`, [profissionalIds]);
    await client.query(`DELETE FROM assinaturas WHERE usuario_id = ANY($1::uuid[])`, [profissionalIds]);
    await client.query(`DELETE FROM usuarios WHERE id = ANY($1::uuid[])`, [profissionalIds]);
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK");
    return { error: "Não foi possível remover — algum profissional ainda tem vínculos em outras áreas do sistema." };
  } finally {
    client.release();
  }

  revalidatePath("/admin/profissionais");
  revalidatePath("/painel/vagas");
  return { ok: true };
}

// ---------------------------------------------------------------------
// CLIENTES — banir/reativar login e remoção
// ---------------------------------------------------------------------

export async function alternarBanidoCliente(clienteId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(
    `UPDATE usuarios SET banido = NOT banido, ativo = CASE WHEN banido THEN true ELSE false END
     WHERE id = $1 AND tipo = 'cliente'`,
    [clienteId]
  );
  revalidatePath("/admin/clientes");
  return { ok: true };
}

/** Apaga o cliente e tudo que depende dele. avaliacoes/avaliacoes_cliente/
 * eventos_rsvp exigem cliente_id NOT NULL (sem cascade) - precisam ser
 * apagadas. pedidos.cliente_id e conversas.cliente_id sao nullable
 * (justamente pra suportar pedido de convidado) - deixamos o pedido existir
 * mas sem vinculo com a conta removida. */
export async function removerCliente(clienteId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM avaliacoes WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM avaliacoes_cliente WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM eventos_rsvp WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM conversas WHERE cliente_id = $1`, [clienteId]);
    await client.query(`UPDATE pedidos SET cliente_id = NULL WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM usuarios WHERE id = $1`, [clienteId]);
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK");
    return { error: "Não foi possível remover esse cliente - ele ainda tem vínculos em outras áreas do sistema." };
  } finally {
    client.release();
  }

  revalidatePath("/admin/clientes");
  revalidatePath("/");
  return { ok: true };
}

/** Converte uma conta de cliente em profissional (cadastro feito no tipo
 * errado). So o admin faz isso, pelo painel /admin/clientes.
 * Mantem login, senha, telefone, nome, CPF, bairro, foto e moedas. Apaga o que
 * so faz sentido pra cliente (avaliacoes, conversas, presencas em eventos) e
 * solta os pedidos publicados (ficam sem vinculo, como em removerCliente).
 * O perfil nasce sem funcoes, entao nao aparece nas buscas das empresas ate o
 * profissional completar o cadastro. Registra um retrato em conversoes_conta. */
export async function converterClienteEmProfissional(clienteId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const cliente = await queryOne<{
    nome: string;
    email: string | null;
    foto_url: string | null;
    cpf: string | null;
    cnpj: string | null;
    tipo_pessoa: string;
    cidade_id: number | null;
    bairro_id: number | null;
  }>(
    `SELECT c.nome, u.email, c.foto_url, c.cpf, c.cnpj, c.tipo_pessoa, c.cidade_id, c.bairro_id
       FROM clientes c JOIN usuarios u ON u.id = c.usuario_id
      WHERE c.usuario_id = $1 AND u.tipo = 'cliente'`,
    [clienteId]
  );
  if (!cliente) return { error: "Cliente não encontrado (ou a conta já foi convertida)." };

  if (cliente.cpf) {
    const cpfEmUso = await queryOne(
      `SELECT usuario_id FROM profissionais WHERE cpf IS NOT NULL AND regexp_replace(cpf, '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g')`,
      [cliente.cpf]
    );
    if (cpfEmUso) return { error: "Esse CPF já está cadastrado em outro profissional. Resolva o duplicado antes de converter." };
  }

  const slug = await gerarSlugUnicoProfissional(cliente.nome);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const contagens = await client.query<{ pedidos: number; conversas: number; avaliacoes: number; avaliacoes_cliente: number; rsvps: number }>(
      `SELECT (SELECT COUNT(*)::int FROM pedidos WHERE cliente_id = $1) AS pedidos,
              (SELECT COUNT(*)::int FROM conversas WHERE cliente_id = $1) AS conversas,
              (SELECT COUNT(*)::int FROM avaliacoes WHERE cliente_id = $1) AS avaliacoes,
              (SELECT COUNT(*)::int FROM avaliacoes_cliente WHERE cliente_id = $1) AS avaliacoes_cliente,
              (SELECT COUNT(*)::int FROM eventos_rsvp WHERE cliente_id = $1) AS rsvps`,
      [clienteId]
    );
    await client.query(`DELETE FROM avaliacoes WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM avaliacoes_cliente WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM eventos_rsvp WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM conversas WHERE cliente_id = $1`, [clienteId]);
    await client.query(`UPDATE pedidos SET cliente_id = NULL WHERE cliente_id = $1`, [clienteId]);
    await client.query(`DELETE FROM clientes WHERE usuario_id = $1`, [clienteId]);
    await client.query(`UPDATE usuarios SET tipo = 'profissional', atualizado_em = now() WHERE id = $1`, [clienteId]);
    await client.query(
      `INSERT INTO profissionais (usuario_id, slug, nome, foto_perfil_url, bairro_id, cpf, pessoa_juridica, cnpj, portfolio_liberado_gratis)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,false)`,
      [
        clienteId,
        slug,
        cliente.nome,
        cliente.foto_url,
        cliente.bairro_id,
        cliente.cpf,
        cliente.tipo_pessoa === "juridica",
        cliente.tipo_pessoa === "juridica" ? cliente.cnpj : null,
      ]
    );
    await client.query(
      `INSERT INTO conversoes_conta (usuario_id, de_tipo, para_tipo, admin_id, dados) VALUES ($1,'cliente','profissional',$2,$3)`,
      [clienteId, session.usuarioId, JSON.stringify({ nome: cliente.nome, cpf: cliente.cpf, cidade_id: cliente.cidade_id, bairro_id: cliente.bairro_id, removido: contagens.rows[0] })]
    );
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK");
    return { error: "Não foi possível converter — a conta ainda tem vínculos em outras áreas do sistema. Nada foi alterado." };
  } finally {
    client.release();
  }

  if (cliente.email) {
    const primeiroNome = cliente.nome.split(" ")[0];
    await sendEmail({
      to: cliente.email,
      subject: "Sua conta na GetFesta agora é de profissional",
      html: `<p>Olá, ${primeiroNome}!</p><p>Ajustamos o seu cadastro na GetFesta: sua conta agora é de <strong>profissional</strong>. Entre normalmente com o mesmo e-mail e senha e complete o seu perfil (funções, bairro e fotos) para aparecer para as empresas.</p><p>Se não foi isso que você pediu, é só responder este e-mail.</p>`,
    });
  }

  revalidatePath("/admin/clientes");
  revalidatePath("/admin/profissionais");
  return { ok: true };
}

/** Liga/desliga uma célula da matriz "função do profissional x categoria da
 * empresa" - define quem aparece em "buscar profissionais" no painel de cada
 * empresa (ver lib/data/profissionais.ts:listProfissionaisCompativeis). */
export async function alternarCompatibilidade(
  categoriaProfissionalId: number,
  categoriaId: number
): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const existe = await queryOne(
    `SELECT 1 FROM categoria_profissional_compatibilidade WHERE categoria_profissional_id = $1 AND categoria_id = $2`,
    [categoriaProfissionalId, categoriaId]
  );
  if (existe) {
    await query(
      `DELETE FROM categoria_profissional_compatibilidade WHERE categoria_profissional_id = $1 AND categoria_id = $2`,
      [categoriaProfissionalId, categoriaId]
    );
  } else {
    await query(
      `INSERT INTO categoria_profissional_compatibilidade (categoria_profissional_id, categoria_id) VALUES ($1,$2)`,
      [categoriaProfissionalId, categoriaId]
    );
  }

  revalidatePath("/admin/categorias-compativeis");
  revalidatePath("/painel/vagas");
  return { ok: true };
}

/** Apaga a empresa e tudo que depende dela. Varias tabelas referenciam
 * empresas/usuarios sem ON DELETE CASCADE (avaliacoes, creditos_compensacao,
 * banners_categoria, destaques, assinaturas, conversas) - precisa limpar
 * essas antes do DELETE FROM usuarios, senao a FK bloqueia. Tudo numa
 * transacao: ou remove tudo, ou nao remove nada. */
export async function removerEmpresa(empresaId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `DELETE FROM creditos_compensacao WHERE empresa_id = $1
         OR pedido_interesse_id IN (SELECT id FROM pedido_interesses WHERE empresa_id = $1)`,
      [empresaId]
    );
    await client.query(`DELETE FROM avaliacoes WHERE empresa_id = $1`, [empresaId]);
    await client.query(`DELETE FROM avaliacoes_cliente WHERE empresa_id = $1`, [empresaId]);
    await client.query(`DELETE FROM banners_categoria WHERE empresa_id = $1`, [empresaId]);
    await client.query(`DELETE FROM destaques WHERE empresa_id = $1`, [empresaId]);
    await client.query(`DELETE FROM conversas WHERE empresa_id = $1`, [empresaId]);
    await client.query(`DELETE FROM assinaturas WHERE usuario_id = $1`, [empresaId]);
    // usuarios -> empresas tem ON DELETE CASCADE, que arrasta o resto
    // (galeria, categorias, areas_atuacao, pacotes, vagas, etc.)
    await client.query(`DELETE FROM usuarios WHERE id = $1`, [empresaId]);
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK");
    return { error: "Não foi possível remover essa empresa - ela ainda tem vínculos em outras áreas do sistema." };
  } finally {
    client.release();
  }

  revalidatePath("/admin/empresas");
  revalidatePath("/");
  return { ok: true };
}

/** Troca a ordem do banner com o vizinho imediatamente anterior/seguinte -
 * simples o bastante pra não precisar de biblioteca de drag-and-drop. */
export async function moverBanner(bannerId: string, direcao: "cima" | "baixo"): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const atual = await queryOne<{ id: string; ordem: number }>(
    `SELECT id, ordem FROM banners_categoria WHERE id = $1`,
    [bannerId]
  );
  if (!atual) return { error: "Banner não encontrado." };

  const vizinho = await queryOne<{ id: string; ordem: number }>(
    direcao === "cima"
      ? `SELECT id, ordem FROM banners_categoria WHERE ordem < $1 ORDER BY ordem DESC LIMIT 1`
      : `SELECT id, ordem FROM banners_categoria WHERE ordem > $1 ORDER BY ordem ASC LIMIT 1`,
    [atual.ordem]
  );
  if (!vizinho) return { ok: true }; // já está na ponta, nada a fazer

  await query(`UPDATE banners_categoria SET ordem = $1 WHERE id = $2`, [vizinho.ordem, atual.id]);
  await query(`UPDATE banners_categoria SET ordem = $1 WHERE id = $2`, [atual.ordem, vizinho.id]);

  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}

// ---------------------------------------------------------------------
// APARENCIA — imagens de fundo trocaveis sem deploy
// ---------------------------------------------------------------------

/** Config generica chave/valor (imagens de fundo, links sociais, dados de
 * contato...). Valor vazio e valido pra texto (ex: link social desabilitado);
 * pra imagens quem chama (AparenciaImageForm) so envia depois de um resize
 * bem-sucedido, entao nunca manda vazio na pratica. */
export async function salvarConfiguracaoSite(chave: string, valor: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(
    `INSERT INTO configuracoes_site (chave, valor, atualizado_em) VALUES ($1, $2, now())
     ON CONFLICT (chave) DO UPDATE SET valor = $2, atualizado_em = now()`,
    [chave, valor]
  );

  revalidatePath("/admin/aparencia");
  revalidatePath("/admin/site");
  revalidatePath("/admin/legal");
  revalidatePath("/");
  revalidatePath("/busca");
  revalidatePath("/contato");
  revalidatePath("/privacidade");
  revalidatePath("/termos");
  revalidatePath("/empresas");
  revalidatePath("/profissionais");
  return { ok: true };
}

// ---------------------------------------------------------------------
// PLANOS — periodicidade com desconto (3/12/24 meses etc.)
// ---------------------------------------------------------------------

export async function criarPlanoPeriodo(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarPlanoPeriodoSchema.safeParse({
    planoId: formData.get("planoId"),
    meses: formData.get("meses"),
    descontoPct: formData.get("descontoPct"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await query(`INSERT INTO plano_periodos (plano_id, meses, desconto_pct) VALUES ($1,$2,$3)`, [
      parsed.data.planoId,
      parsed.data.meses,
      parsed.data.descontoPct,
    ]);
  } catch {
    return { error: "Já existe uma periodicidade com esse número de meses pra esse plano." };
  }

  revalidatePath("/admin/planos");
  redirect("/admin/planos");
}

/** Admin cadastra uma empresa manualmente (ex.: fechou por telefone/pessoalmente
 * e quer deixar o perfil pronto) - mesmo fluxo de dados de registrarEmpresa
 * (lib/actions/auth.ts), só que sem os checkboxes de aceite (quem preenche
 * é o admin, nao a empresa) e sem criar sessao pro admin virar a empresa. A
 * empresa entra depois com o e-mail/senha que o admin definir aqui. Regra de
 * e-mail/CNPJ únicos continua igual pra qualquer cadastro, sem excecao. */
export async function criarEmpresaManual(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarEmpresaManualSchema.safeParse({
    nomeFantasia: formData.get("nomeFantasia"),
    razaoSocial: formData.get("razaoSocial"),
    cnpj: formData.get("cnpj"),
    email: formData.get("email"),
    telefoneContato: formData.get("telefoneContato"),
    instagram: formData.get("instagram") || undefined,
    senha: formData.get("senha"),
    cidadeId: formData.get("cidadeId"),
    categoriaIds: formData.getAll("categoriaIds"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const cnpjLimpo = parsed.data.cnpj.replace(/\D/g, "");
  const existente = await queryOne(
    `SELECT u.id FROM usuarios u WHERE u.email = $1
     UNION SELECT e.usuario_id FROM empresas e WHERE regexp_replace(e.cnpj, '\\D', '', 'g') = $2`,
    [parsed.data.email, cnpjLimpo]
  );
  if (existente) return { error: "Já existe uma conta com esse e-mail ou CNPJ." };

  const senhaHash = await hashPassword(parsed.data.senha);
  const usuario = await queryOne<{ id: string }>(
    `INSERT INTO usuarios (tipo, email, senha_hash, telefone) VALUES ('empresa', $1, $2, $3) RETURNING id`,
    [parsed.data.email, senhaHash, parsed.data.telefoneContato]
  );
  if (!usuario) return { error: "Não foi possível criar a conta, tente novamente." };

  const slug = await gerarSlugUnicoEmpresa(parsed.data.nomeFantasia);
  await query(
    `INSERT INTO empresas (usuario_id, slug, razao_social, nome_fantasia, cnpj, instagram, telefone_contato)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      usuario.id,
      slug,
      parsed.data.razaoSocial,
      parsed.data.nomeFantasia,
      parsed.data.cnpj,
      parsed.data.instagram ?? null,
      parsed.data.telefoneContato,
    ]
  );

  for (const categoriaId of parsed.data.categoriaIds) {
    await query(`INSERT INTO empresa_categorias (empresa_id, categoria_id) VALUES ($1,$2)`, [usuario.id, categoriaId]);
  }
  await query(`INSERT INTO empresa_areas_atuacao (empresa_id, cidade_id, bairro_id) VALUES ($1,$2,NULL)`, [
    usuario.id,
    parsed.data.cidadeId,
  ]);

  const planoGratis = await queryOne<{ id: number }>(`SELECT id FROM planos WHERE tipo = 'empresa_gratis' LIMIT 1`);
  if (planoGratis) {
    await query(`INSERT INTO assinaturas (usuario_id, plano_id, status) VALUES ($1,$2,'ativa')`, [
      usuario.id,
      planoGratis.id,
    ]);
  }
  await validarCnpjDaEmpresa(usuario.id, 5000);

  revalidatePath("/admin/empresas");
  redirect("/admin/empresas");
}

export async function alternarPlanoPeriodoAtivo(periodoId: number): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE plano_periodos SET ativo = NOT ativo WHERE id = $1`, [periodoId]);
  revalidatePath("/admin/planos");
  return { ok: true };
}

export async function removerPlanoPeriodo(periodoId: number): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`DELETE FROM plano_periodos WHERE id = $1`, [periodoId]);
  revalidatePath("/admin/planos");
  return { ok: true };
}

// ---------------------------------------------------------------------
// USUARIOS ADMIN — adicionar/remover quem tem acesso ao painel
// ---------------------------------------------------------------------

export async function criarAdmin(_prevState: BannerActionState, formData: FormData): Promise<BannerActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarAdminSchema.safeParse({
    email: formData.get("email"),
    senha: formData.get("senha"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const existente = await queryOne(`SELECT id FROM usuarios WHERE email = $1`, [parsed.data.email]);
  if (existente) return { error: "Já existe uma conta com esse e-mail." };

  const senhaHash = await hashPassword(parsed.data.senha);
  await query(`INSERT INTO usuarios (tipo, email, senha_hash, ativo) VALUES ('admin', $1, $2, true)`, [
    parsed.data.email,
    senhaHash,
  ]);

  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios");
}

/** Nao deixa remover a si mesmo (evitaria o admin se travar fora do painel
 * sem querer) nem remover o ultimo admin restante (ninguem mais teria acesso). */
export async function removerAdmin(adminId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };
  if (session.usuarioId === adminId) return { error: "Você não pode remover a própria conta." };

  const total = await queryOne<{ total: string }>(`SELECT count(*) AS total FROM usuarios WHERE tipo = 'admin'`);
  if (Number(total?.total ?? 0) <= 1) return { error: "Precisa sobrar pelo menos um admin." };

  await query(`DELETE FROM usuarios WHERE id = $1 AND tipo = 'admin'`, [adminId]);
  revalidatePath("/admin/usuarios");
  return { ok: true };
}

// ---------------------------------------------------------------------
// PAGAMENTOS — acompanhamento manual de assinaturas (ate a integracao real
// com o Mercado Pago existir - ver mercado_pago_assinatura_id em assinaturas)
// ---------------------------------------------------------------------

export async function marcarAssinaturaPaga(formData: FormData): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = marcarAssinaturaPagaSchema.safeParse({
    empresaId: formData.get("empresaId"),
    meses: formData.get("meses"),
  });
  if (!parsed.success) return { error: "Dados inválidos." };

  const atual = await queryOne<{ id: string; plano_id: number; valor_mensal: string }>(
    `SELECT a.id, a.plano_id, p.valor_mensal
     FROM assinaturas a JOIN planos p ON p.id = a.plano_id
     WHERE a.usuario_id = $1 ORDER BY a.criado_em DESC LIMIT 1`,
    [parsed.data.empresaId]
  );
  if (!atual) return { error: "Essa empresa ainda não tem assinatura." };

  await query(
    `UPDATE assinaturas SET status = 'ativa', fim_em = GREATEST(COALESCE(fim_em, now()), now()) + ($2::text || ' months')::interval
     WHERE id = $1`,
    [atual.id, parsed.data.meses]
  );

  // registra no fluxo de caixa (lib/data/admin.ts:getFluxoCaixaResumo/listPagamentosAdmin)
  await query(`INSERT INTO pagamentos (assinatura_id, valor, status, pago_em) VALUES ($1, $2, 'aprovado', now())`, [
    atual.id,
    Number(atual.valor_mensal) * parsed.data.meses,
  ]);

  revalidatePath("/admin/pagamentos");
  revalidatePath("/admin/financeiro");
  revalidatePath("/admin");
  return { ok: true };
}

export async function marcarAssinaturaAtrasada(empresaId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(
    `UPDATE assinaturas SET status = 'atrasada'
     WHERE id = (SELECT id FROM assinaturas WHERE usuario_id = $1 ORDER BY criado_em DESC LIMIT 1)`,
    [empresaId]
  );

  revalidatePath("/admin/pagamentos");
  return { ok: true };
}

export async function trocarPlanoManualAdmin(empresaId: string, planoId: number): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = trocarPlanoManualSchema.safeParse({ empresaId, planoId });
  if (!parsed.success) return { error: "Dados inválidos." };

  await query(`INSERT INTO assinaturas (usuario_id, plano_id, status) VALUES ($1, $2, 'ativa')`, [
    parsed.data.empresaId,
    parsed.data.planoId,
  ]);

  revalidatePath("/admin/pagamentos");
  revalidatePath("/painel");
  return { ok: true };
}

// ---------------------------------------------------------------------
// MODERACAO DE PEDIDOS
// ---------------------------------------------------------------------

export async function alternarPedidoOculto(pedidoId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE pedidos SET oculto_admin = NOT oculto_admin WHERE id = $1`, [pedidoId]);
  revalidatePath("/admin/pedidos");
  revalidatePath("/");
  revalidatePath("/pedidos");
  return { ok: true };
}

export async function removerPedidoAdmin(pedidoId: string): Promise<SimpleActionResult> {
  return removerPedidosEmLote([pedidoId]);
}

/** avaliacoes/avaliacoes_cliente exigem pedido_id NOT NULL (sem cascade) -
 * precisam ser apagadas antes; conversas/eventos_rsvp sao nullable mas nao
 * tem cascade tambem, entao limpamos igual pra nao deixar lixo referenciando
 * um pedido que nao existe mais. pedido_categorias tem ON DELETE CASCADE. */
export async function removerPedidosEmLote(pedidoIds: string[]): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };
  if (pedidoIds.length === 0) return { error: "Nenhum pedido selecionado." };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM avaliacoes WHERE pedido_id = ANY($1::uuid[])`, [pedidoIds]);
    await client.query(`DELETE FROM avaliacoes_cliente WHERE pedido_id = ANY($1::uuid[])`, [pedidoIds]);
    await client.query(`DELETE FROM conversas WHERE pedido_id = ANY($1::uuid[])`, [pedidoIds]);
    await client.query(`DELETE FROM eventos_rsvp WHERE pedido_id = ANY($1::uuid[])`, [pedidoIds]);
    await client.query(`DELETE FROM pedidos WHERE id = ANY($1::uuid[])`, [pedidoIds]);
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK");
    return { error: "Não foi possível remover — algum pedido ainda tem vínculos em outras áreas do sistema." };
  } finally {
    client.release();
  }

  revalidatePath("/admin/pedidos");
  revalidatePath("/");
  revalidatePath("/pedidos");
  return { ok: true };
}

// ---------------------------------------------------------------------
// PRODUTOS AFILIADOS ("Produtos para sua festa") — CRUD do admin
// ---------------------------------------------------------------------

export type ProdutoAfiliadoActionState = { error?: string; success?: boolean } | undefined;

function revalidarProdutosAfiliados(slug?: string) {
  revalidatePath("/admin/produtos-afiliados");
  revalidatePath("/produtos");
  if (slug) revalidatePath(`/produtos/${slug}`);
}

export async function criarProdutoAfiliado(
  _prevState: ProdutoAfiliadoActionState,
  formData: FormData
): Promise<ProdutoAfiliadoActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = criarProdutoAfiliadoSchema.safeParse({
    nome: formData.get("nome"),
    imagemUrl: formData.get("imagemUrl") || undefined,
    preco: formData.get("preco"),
    categoria: formData.get("categoria"),
    tema: formData.get("tema") || undefined,
    faixaEtaria: formData.get("faixaEtaria") || undefined,
    urlProduto: formData.get("urlProduto"),
    urlAfiliado: formData.get("urlAfiliado") || undefined,
    destaque: formData.get("destaque") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const slug = await gerarSlugUnicoProdutoAfiliado(parsed.data.nome);

  await query(
    `INSERT INTO produtos_afiliados (slug, nome, imagem_url, preco, categoria, tema, faixa_etaria, url_produto, url_afiliado, destaque, ativo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)`,
    [
      slug,
      parsed.data.nome,
      parsed.data.imagemUrl || null,
      parsed.data.preco,
      parsed.data.categoria,
      parsed.data.tema || null,
      parsed.data.faixaEtaria || null,
      parsed.data.urlProduto,
      parsed.data.urlAfiliado || null,
      parsed.data.destaque === "on",
    ]
  );

  revalidarProdutosAfiliados();
  redirect("/admin/produtos-afiliados");
}

export async function atualizarProdutoAfiliado(
  _prevState: ProdutoAfiliadoActionState,
  formData: FormData
): Promise<ProdutoAfiliadoActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  const parsed = atualizarProdutoAfiliadoSchema.safeParse({
    id: formData.get("id"),
    nome: formData.get("nome"),
    imagemUrl: formData.get("imagemUrl") || undefined,
    preco: formData.get("preco"),
    categoria: formData.get("categoria"),
    tema: formData.get("tema") || undefined,
    faixaEtaria: formData.get("faixaEtaria") || undefined,
    urlProduto: formData.get("urlProduto"),
    urlAfiliado: formData.get("urlAfiliado") || undefined,
    destaque: formData.get("destaque") || undefined,
    ativo: formData.get("ativo") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const atual = await queryOne<{ slug: string }>(`SELECT slug FROM produtos_afiliados WHERE id = $1`, [parsed.data.id]);
  if (!atual) return { error: "Produto não encontrado." };

  await query(
    `UPDATE produtos_afiliados SET
       nome = $1, imagem_url = $2, preco = $3, categoria = $4, tema = $5, faixa_etaria = $6,
       url_produto = $7, url_afiliado = $8, destaque = $9, ativo = $10, atualizado_em = now()
     WHERE id = $11`,
    [
      parsed.data.nome,
      parsed.data.imagemUrl || null,
      parsed.data.preco,
      parsed.data.categoria,
      parsed.data.tema || null,
      parsed.data.faixaEtaria || null,
      parsed.data.urlProduto,
      parsed.data.urlAfiliado || null,
      parsed.data.destaque === "on",
      parsed.data.ativo === "on",
      parsed.data.id,
    ]
  );

  revalidarProdutosAfiliados(atual.slug);
  redirect("/admin/produtos-afiliados");
}

export async function alternarProdutoAfiliadoAtivo(produtoId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE produtos_afiliados SET ativo = NOT ativo, atualizado_em = now() WHERE id = $1`, [produtoId]);
  revalidarProdutosAfiliados();
  return { ok: true };
}

export async function alternarProdutoAfiliadoDestaque(produtoId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`UPDATE produtos_afiliados SET destaque = NOT destaque, atualizado_em = now() WHERE id = $1`, [produtoId]);
  revalidarProdutosAfiliados();
  return { ok: true };
}

export async function removerProdutoAfiliado(produtoId: string): Promise<SimpleActionResult> {
  const session = await requireAdmin();
  if (!session) return { error: "Sessão inválida." };

  await query(`DELETE FROM produtos_afiliados WHERE id = $1`, [produtoId]);
  revalidarProdutosAfiliados();
  return { ok: true };
}
