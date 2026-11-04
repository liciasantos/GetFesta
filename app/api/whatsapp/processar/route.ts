import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { enfileirarLembretes, enfileirarReforcosPedidos, enfileirarReforcosVagas } from "@/lib/whatsapp/avisos";
import { getWhatsAppConfig, processarFila } from "@/lib/whatsapp/fila";
import { segredoConfere } from "../autorizacao";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CHAVE_LEMBRETES = "whatsapp_lembretes_dia";
const CHAVE_REFORCOS = "whatsapp_reforcos_dia";
const CHAVE_REFORCOS_PEDIDOS = "whatsapp_reforcos_pedidos_dia";

/** Marca a rotina diária como feita hoje; true se ainda não tinha rodado. */
async function primeiraVezHoje(chave: string, dia: string): Promise<boolean> {
  const ultimo = await queryOne<{ valor: string }>(`SELECT valor FROM configuracoes_site WHERE chave = $1`, [chave]);
  if (ultimo?.valor === dia) return false;
  await query(
    `INSERT INTO configuracoes_site (chave, valor, atualizado_em) VALUES ($1, $2, now())
     ON CONFLICT (chave) DO UPDATE SET valor = $2, atualizado_em = now()`,
    [chave, dia]
  );
  return true;
}

/**
 * Chamado a cada minuto pelo cron do servidor do WAHA:
 *   curl -H "Authorization: Bearer $WHATSAPP_SECRET" https://SITE/api/whatsapp/processar
 * Uma vez por dia enfileira os lembretes de véspera (a partir das 9h) e os
 * reforços de vagas e de pedidos abertos (a partir das 10h); em toda chamada envia o que
 * estiver na fila por até ~50s.
 */
export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!segredoConfere(auth)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const cfg = await getWhatsAppConfig();
  let lembretes = 0;
  let reforcos: { vagas: number; mensagens: number } | null = null;
  let reforcosPedidos: { pedidos: number; mensagens: number } | null = null;
  if (cfg.ativo && (cfg.lembretes || cfg.reforcoVagas || cfg.reforcoPedidos)) {
    const agora = await queryOne<{ dia: string; hora: number }>(
      `SELECT to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS dia,
              extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo')::int AS hora`
    );
    if (agora && cfg.lembretes && agora.hora >= 9 && (await primeiraVezHoje(CHAVE_LEMBRETES, agora.dia))) {
      lembretes = await enfileirarLembretes();
    }
    if (agora && cfg.reforcoVagas && agora.hora >= 10 && (await primeiraVezHoje(CHAVE_REFORCOS, agora.dia))) {
      reforcos = await enfileirarReforcosVagas(cfg.reforcoDias);
    }
    if (agora && cfg.reforcoPedidos && agora.hora >= 10 && (await primeiraVezHoje(CHAVE_REFORCOS_PEDIDOS, agora.dia))) {
      reforcosPedidos = await enfileirarReforcosPedidos(cfg.reforcoPedidosDias);
    }
  }

  const r = await processarFila(50_000);
  return NextResponse.json({ ...r, lembretesEnfileirados: lembretes, reforcos, reforcosPedidos });
}

export const POST = GET;
