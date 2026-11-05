"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ehLocalAnuncio, type LocalAnuncio } from "@/lib/anuncios";

export type AnuncioFormState = { error?: string } | undefined;
type Resultado = { ok?: boolean; error?: string };

async function ehAdmin() {
  const s = await getSession();
  return !!s && s.tipo === "admin";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function revalidar() {
  revalidatePath("/admin/anuncios");
  revalidatePath("/");
}

/** Clique no anúncio - qualquer visitante, mesmo padrão do clique em produto
 * (lib/actions/produtos-afiliados.ts). */
export async function registrarCliqueAnuncio(
  anuncioId: string,
  local: string,
): Promise<void> {
  if (!UUID.test(anuncioId) || !ehLocalAnuncio(local)) return;
  try {
    await query(
      `INSERT INTO anuncio_eventos (anuncio_id, tipo, local) SELECT id, 'clique', $2 FROM anuncios WHERE id = $1`,
      [anuncioId, local],
    );
  } catch (err) {
    console.error("Falha ao registrar clique de anúncio:", err);
  }
}

function texto(fd: FormData, campo: string, max: number): string | null {
  const v = String(fd.get(campo) ?? "").trim();
  return v ? v.slice(0, max) : null;
}

function data(fd: FormData, campo: string): string | null {
  const v = String(fd.get(campo) ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

/** Cria (sem `id`) ou atualiza um anúncio. */
export async function salvarAnuncio(
  _prev: AnuncioFormState,
  fd: FormData,
): Promise<AnuncioFormState> {
  if (!(await ehAdmin())) return { error: "Sem permissão." };

  const id = String(fd.get("id") ?? "");
  const anunciante = texto(fd, "anunciante", 80);
  const titulo = texto(fd, "titulo", 120);
  const descricao = texto(fd, "texto", 240);
  const botao = texto(fd, "botaoLabel", 40) ?? "Saiba mais";
  const url = texto(fd, "url", 500);
  const imagem = String(fd.get("imagem") ?? "").trim() || null;
  const locais = fd
    .getAll("locais")
    .map(String)
    .filter(ehLocalAnuncio) as LocalAnuncio[];
  const inicio = data(fd, "inicioEm");
  const fim = data(fd, "fimEm");

  if (!anunciante) return { error: "Informe o nome do anunciante." };
  if (!titulo) return { error: "Informe o título do anúncio." };
  if (!url || !/^https:\/\/[^\s]+$/i.test(url))
    return { error: "O link precisa começar com https://" };
  if (
    imagem &&
    !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(imagem) &&
    !/^https:\/\/[^\s]+$/i.test(imagem)
  ) {
    return { error: "Imagem inválida." };
  }
  if (imagem && imagem.length > 3_000_000)
    return { error: "Imagem muito grande." };
  if (locais.length === 0)
    return { error: "Escolha pelo menos um lugar onde o anúncio aparece." };
  if (inicio && fim && fim < inicio)
    return { error: "A data de saída é antes da data de entrada." };

  if (id) {
    if (!UUID.test(id)) return { error: "Anúncio inválido." };
    await query(
      `UPDATE anuncios SET anunciante=$2, titulo=$3, texto=$4, botao_label=$5, url=$6, imagem=$7, locais=$8,
              inicio_em=$9, fim_em=$10, atualizado_em=now()
        WHERE id=$1`,
      [
        id,
        anunciante,
        titulo,
        descricao,
        botao,
        url,
        imagem,
        locais,
        inicio,
        fim,
      ],
    );
  } else {
    const max = await queryOne<{ max: number | null }>(
      `SELECT max(ordem) AS max FROM anuncios`,
    );
    await query(
      `INSERT INTO anuncios (anunciante, titulo, texto, botao_label, url, imagem, locais, inicio_em, fim_em, ordem)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        anunciante,
        titulo,
        descricao,
        botao,
        url,
        imagem,
        locais,
        inicio,
        fim,
        (max?.max ?? 0) + 1,
      ],
    );
  }
  revalidar();
  redirect("/admin/anuncios");
}

export async function alternarAnuncioAtivo(id: string): Promise<Resultado> {
  if (!(await ehAdmin())) return { error: "Sem permissão." };
  if (!UUID.test(id)) return { error: "Anúncio inválido." };
  await query(
    `UPDATE anuncios SET ativo = NOT ativo, atualizado_em = now() WHERE id = $1`,
    [id],
  );
  revalidar();
  return { ok: true };
}

export async function removerAnuncio(id: string): Promise<Resultado> {
  if (!(await ehAdmin())) return { error: "Sem permissão." };
  if (!UUID.test(id)) return { error: "Anúncio inválido." };
  await query(`DELETE FROM anuncios WHERE id = $1`, [id]);
  revalidar();
  return { ok: true };
}

export async function moverAnuncio(
  id: string,
  direcao: "cima" | "baixo",
): Promise<Resultado> {
  if (!(await ehAdmin())) return { error: "Sem permissão." };
  if (!UUID.test(id)) return { error: "Anúncio inválido." };
  const lista = await query<{ id: string }>(
    `SELECT id FROM anuncios ORDER BY ordem, criado_em`,
  );
  const i = lista.findIndex((a) => a.id === id);
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= lista.length) return { ok: true };
  [lista[i], lista[j]] = [lista[j], lista[i]];
  // renumera tudo (as ordens podem estar repetidas)
  await query(
    `UPDATE anuncios a SET ordem = v.ordem FROM unnest($1::uuid[]) WITH ORDINALITY AS v(id, ordem) WHERE a.id = v.id`,
    [lista.map((a) => a.id)],
  );
  revalidar();
  return { ok: true };
}
