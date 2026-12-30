"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getUsoPropostas } from "@/lib/data/propostas";
import { getSlugsCategoriasEmpresa, getUsoContratos } from "@/lib/data/contratos";
import { getPedidoParaProposta } from "@/lib/data/pedidos";
import { novoTokenAssinatura } from "@/lib/assinatura";
import { SITE_URL } from "@/lib/site-url";
import { CATEGORIAS_CONTRATO, DADOS_VAZIOS, categoriaValida, clausulasDoModelo, lerValor, modelosParaEmpresa, novoIdClausula, type DadosContrato } from "@/lib/contratos";
import {
  CATEGORIAS_PROPOSTA,
  DADOS_PROPOSTA_VAZIOS,
  calcularTotais,
  type DadosProposta,
  type ItemProposta,
  VALIDADE_PADRAO_DIAS,
  categoriaPropostaValida,
  modeloDaProposta,
} from "@/lib/propostas";

export type PropostaActionState = { error?: string; ok?: boolean } | undefined;

async function sessaoEmpresa() {
  const s = await getSession();
  return s && s.tipo === "empresa" ? s : null;
}

const texto = (max: number) => z.string().trim().max(max);
const data = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const hora = z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]);

/** Cria uma proposta a partir do modelo da categoria (respeita o limite do plano Grátis). */
export async function criarProposta(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");

  const uso = await getUsoPropostas(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/propostas?limite=1");

  const escolhida = String(formData.get("modelo") ?? "generico");
  const categoria = categoriaPropostaValida(escolhida) ? escolhida : "generico";
  const modelo = modeloDaProposta(categoria);

  // validade sugerida: hoje + 7 dias (data de Brasília)
  const validade = await queryOne<{ d: string }>(
    `SELECT to_char((now() AT TIME ZONE 'America/Sao_Paulo')::date + $1::int, 'YYYY-MM-DD') AS d`,
    [VALIDADE_PADRAO_DIAS]
  );

  const nova = await queryOne<{ id: string }>(
    `INSERT INTO propostas (empresa_id, titulo, categoria, dados, itens, secoes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [
      session.usuarioId,
      `${CATEGORIAS_PROPOSTA[categoria].nome} (nova)`,
      categoria,
      JSON.stringify({ ...DADOS_PROPOSTA_VAZIOS, validade: validade?.d ?? "" }),
      JSON.stringify(modelo.itens),
      JSON.stringify(modelo.secoes),
    ]
  );
  revalidatePath("/painel/propostas");
  redirect(`/painel/propostas/${nova!.id}`);
}

/** Pedido de um cliente → proposta já com data, local e o que ele pediu. O contato do cliente só vem junto se já foi
 * liberado para esta empresa (mesma regra do botão de WhatsApp). Uma proposta por pedido: se já existe, abre a existente. */
export async function criarPropostaDoPedido(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  const pedido = await getPedidoParaProposta(String(formData.get("pedidoId") ?? ""), session.usuarioId);
  if (!pedido) redirect("/painel/pedidos");
  if (pedido.proposta_id) redirect(`/painel/propostas/${pedido.proposta_id}`);

  const uso = await getUsoPropostas(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/propostas?limite=1");

  // modelo do tipo de trabalho da empresa (o primeiro que não seja o genérico); senão, o genérico
  const sugeridos = modelosParaEmpresa(await getSlugsCategoriasEmpresa(session.usuarioId));
  const categoria = sugeridos.destaque.find((k) => k !== "generico") ?? "generico";
  const modelo = modeloDaProposta(categoria);

  const validade = await queryOne<{ d: string }>(
    `SELECT to_char((now() AT TIME ZONE 'America/Sao_Paulo')::date + $1::int, 'YYYY-MM-DD') AS d`,
    [VALIDADE_PADRAO_DIAS]
  );
  const liberado = pedido.interesse_status === "contato_liberado";
  const dados = {
    ...DADOS_PROPOSTA_VAZIOS,
    validade: validade?.d ?? "",
    dataEvento: pedido.data_evento,
    localEvento: [pedido.bairro_nome, pedido.cidade_nome].filter(Boolean).join(", "),
    ...(liberado ? { clienteNome: pedido.nome_temp, clienteWhatsapp: pedido.telefone_temp } : {}),
  };
  const orcamento =
    pedido.orcamento_min || pedido.orcamento_max
      ? ` Orçamento informado: ${[pedido.orcamento_min && `a partir de R$ ${Number(pedido.orcamento_min).toLocaleString("pt-BR")}`, pedido.orcamento_max && `até R$ ${Number(pedido.orcamento_max).toLocaleString("pt-BR")}`].filter(Boolean).join(" ")}.`
      : "";
  const secoes = [{ id: novoIdClausula(), titulo: "O que você pediu", texto: `${pedido.descricao.trim()}${orcamento}` }, ...modelo.secoes];

  const nova = await queryOne<{ id: string }>(
    `INSERT INTO propostas (empresa_id, titulo, categoria, dados, itens, secoes, pedido_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [
      session.usuarioId,
      `${pedido.tipo_evento.slice(0, 100)} - ${pedido.data_evento.split("-").reverse().slice(0, 2).join("/")}`,
      categoria,
      JSON.stringify(dados),
      JSON.stringify(modelo.itens),
      JSON.stringify(secoes),
      pedido.id,
    ]
  );
  revalidatePath("/painel/propostas");
  revalidatePath("/painel/pedidos");
  redirect(`/painel/propostas/${nova!.id}?doPedido=1`);
}

const salvarSchema = z.object({
  titulo: texto(180).min(1, "Dê um nome à proposta."),
  dados: z.object({
    clienteNome: texto(180),
    clienteWhatsapp: texto(30),
    clienteEmail: texto(160),
    dataEvento: data,
    horaInicio: hora,
    horaFim: hora,
    convidados: texto(10),
    localEvento: texto(300),
    desconto: texto(20),
    sinal: texto(20),
    sinalPrazo: data,
    restantePrazo: data,
    validade: data,
  }),
  itens: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        descricao: texto(200),
        quantidade: texto(10),
        valorUnit: texto(20),
      })
    )
    .max(40),
  secoes: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        titulo: texto(120),
        texto: z.string().max(4000),
      })
    )
    .max(20),
});

export async function salvarProposta(id: string, payload: unknown): Promise<PropostaActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const parsed = salvarSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const r = await queryOne<{ id: string }>(
    `UPDATE propostas SET titulo = $3, dados = $4, itens = $5, secoes = $6, atualizado_em = now()
      WHERE id = $1 AND empresa_id = $2 AND aceita_em IS NULL RETURNING id`,
    [id, session.usuarioId, parsed.data.titulo, JSON.stringify(parsed.data.dados), JSON.stringify(parsed.data.itens), JSON.stringify(parsed.data.secoes)]
  );
  if (!r) return { error: "Esta proposta já foi aceita pelo cliente e não pode mais ser alterada (ou não foi encontrada)." };
  revalidatePath("/painel/propostas");
  return { ok: true };
}

const STATUS_OK = ["rascunho", "enviada", "aceita", "recusada"];

export async function mudarStatusProposta(id: string, status: string): Promise<PropostaActionState> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  if (!STATUS_OK.includes(status)) return { error: "Status inválido." };
  await query(`UPDATE propostas SET status = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, status]);
  revalidatePath("/painel/propostas");
  return { ok: true };
}

export async function excluirProposta(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  const id = String(formData.get("id") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) await query(`DELETE FROM propostas WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId]);
  revalidatePath("/painel/propostas");
  redirect("/painel/propostas");
}

/** Gera (ou reaproveita) o link público para o cliente ver e aceitar a proposta.
 * Ao gerar, a proposta passa de rascunho para enviada. */
export async function gerarLinkProposta(id: string): Promise<{ error?: string; url?: string }> {
  const session = await sessaoEmpresa();
  if (!session) return { error: "Sessão inválida." };
  const p = await queryOne<{ token: string | null; aceita_em: Date | null; recusada_em: Date | null }>(
    `SELECT token, aceita_em, recusada_em FROM propostas WHERE id = $1 AND empresa_id = $2`,
    [id, session.usuarioId]
  );
  if (!p) return { error: "Proposta não encontrada." };
  if (p.aceita_em) return { error: "Esta proposta já foi aceita." };
  let token = p.token;
  if (!token) {
    token = novoTokenAssinatura();
    await query(`UPDATE propostas SET token = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, token]);
  }
  // link novo (ou reenvio de proposta recusada) volta a valer como "enviada"
  await query(
    `UPDATE propostas SET status = 'enviada', recusada_em = NULL, recusa_motivo = NULL, atualizado_em = now()
      WHERE id = $1 AND empresa_id = $2 AND status IN ('rascunho', 'recusada')`,
    [id, session.usuarioId]
  );
  revalidatePath("/painel/propostas");
  return { url: `${SITE_URL}/proposta/${token}` };
}

/** Proposta aceita → cria o contrato já preenchido com os dados dela (1 clique). */
export async function criarContratoDaProposta(formData: FormData): Promise<void> {
  const session = await sessaoEmpresa();
  if (!session) redirect("/entrar?tipo=empresa");
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/painel/propostas");

  const p = await queryOne<{
    titulo: string;
    categoria: string;
    status: string;
    dados: Partial<DadosProposta>;
    itens: ItemProposta[];
    contrato_id: string | null;
  }>(`SELECT titulo, categoria, status, dados, itens, contrato_id FROM propostas WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId]);
  if (!p) redirect("/painel/propostas");
  if (p.contrato_id) redirect(`/painel/contratos/${p.contrato_id}`);
  if (p.status !== "aceita") redirect(`/painel/propostas/${id}`);

  const uso = await getUsoContratos(session.usuarioId);
  if (uso.limite !== null && uso.usados >= uso.limite) redirect("/painel/contratos?limite=1");

  const d = { ...DADOS_PROPOSTA_VAZIOS, ...p.dados };
  const itens = Array.isArray(p.itens) ? p.itens : [];
  const totais = calcularTotais(itens, d.desconto);
  const temValor = itens.some((i) => lerValor(i.valorUnit) !== null);
  const servicos = itens
    .filter((i) => i.descricao.trim())
    .map((i) => `${i.quantidade.trim() && i.quantidade.trim() !== "1" ? `${i.quantidade.trim()}x ` : ""}${i.descricao.trim()}`)
    .join("; ")
    .slice(0, 1500);
  const categoria = categoriaValida(p.categoria) ? p.categoria : "generico";
  const dadosContrato: DadosContrato = {
    ...DADOS_VAZIOS,
    clienteNome: d.clienteNome,
    clienteWhatsapp: d.clienteWhatsapp,
    clienteEmail: d.clienteEmail,
    dataEvento: d.dataEvento,
    horaInicio: d.horaInicio,
    horaFim: d.horaFim,
    convidados: d.convidados,
    localEvento: d.localEvento,
    servicos,
    valorTotal: temValor ? totais.total.toFixed(2).replace(".", ",") : "",
    sinal: d.sinal,
    sinalPrazo: d.sinalPrazo,
    restantePrazo: d.restantePrazo,
  };

  const novo = await queryOne<{ id: string }>(
    `INSERT INTO contratos (empresa_id, titulo, categoria, dados, clausulas) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [session.usuarioId, d.clienteNome ? `${CATEGORIAS_CONTRATO[categoria].nome} - ${d.clienteNome}` : `${CATEGORIAS_CONTRATO[categoria].nome} (novo)`, categoria, JSON.stringify(dadosContrato), JSON.stringify(clausulasDoModelo(categoria))]
  );
  await query(`UPDATE propostas SET contrato_id = $3, atualizado_em = now() WHERE id = $1 AND empresa_id = $2`, [id, session.usuarioId, novo!.id]);
  revalidatePath("/painel/contratos");
  revalidatePath("/painel/propostas");
  redirect(`/painel/contratos/${novo!.id}`);
}
