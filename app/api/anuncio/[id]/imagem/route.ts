import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { parseDataUri } from "@/lib/data-uri";

/** Serve a imagem de um anúncio pago (guardada como data URI em anuncios.imagem)
 * como arquivo de verdade, com Cache-Control próprio - em vez de embutir o base64
 * inteiro no HTML de cada página que mostra o anúncio (a home chegou a passar de
 * 900 KB por causa disso). A URL leva ?v=<tamanho> pra trocar quando a imagem muda. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Não encontrado", { status: 404 });

  const anuncio = await queryOne<{ imagem: string | null }>(`SELECT imagem FROM anuncios WHERE id = $1`, [id]);
  if (!anuncio?.imagem) return new NextResponse("Não encontrado", { status: 404 });

  const parsed = parseDataUri(anuncio.imagem);
  if (!parsed) return new NextResponse("Imagem inválida", { status: 500 });

  return new NextResponse(parsed.bytes, {
    headers: {
      "Content-Type": parsed.mime,
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
