import webpush from "web-push";
import { query } from "@/lib/db";

/** Notificações push do app (PWA), padrão Web Push com chaves VAPID - sem
 * serviço pago no meio. Chaves em VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
 * (gerar com `npx web-push generate-vapid-keys`). Sem as chaves, tudo aqui
 * vira no-op e o site segue funcionando. */

export type MensagemPush = {
  titulo: string;
  texto: string;
  /** caminho no site aberto ao tocar na notificação (ex: "/vaga/123") */
  url: string;
  /** notificações com a mesma tag se substituem no aparelho */
  tag?: string;
};

let configurado: boolean | null = null;

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY?.trim() || null;
}

export function pushConfigurado(): boolean {
  if (configurado !== null) return configurado;
  const pub = vapidPublicKey();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!pub || !priv) return (configurado = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT?.trim() || "mailto:contato@getfesta.com.br", pub, priv);
  return (configurado = true);
}

type Inscricao = { id: string; endpoint: string; p256dh: string; auth: string };

/** Envia para todos os aparelhos inscritos desses usuários. Inscrições que o
 * navegador já descartou (404/410) são apagadas. Nunca lança erro. */
export async function enviarPush(usuarioIds: string[], msg: MensagemPush): Promise<number> {
  try {
    if (usuarioIds.length === 0 || !pushConfigurado()) return 0;
    const inscricoes = await query<Inscricao>(
      `SELECT pi.id, pi.endpoint, pi.p256dh, pi.auth
         FROM push_inscricoes pi JOIN usuarios u ON u.id = pi.usuario_id
        WHERE pi.usuario_id = ANY($1::uuid[]) AND u.ativo AND NOT u.banido`,
      [[...new Set(usuarioIds)]]
    );
    if (inscricoes.length === 0) return 0;

    const payload = JSON.stringify({ title: msg.titulo, body: msg.texto, url: msg.url, tag: msg.tag });
    const enviados: string[] = [];
    const mortos: string[] = [];
    // em lotes, pra não abrir centenas de conexões de uma vez
    for (let i = 0; i < inscricoes.length; i += 20) {
      const lote = inscricoes.slice(i, i + 20);
      await Promise.all(
        lote.map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
              TTL: 60 * 60 * 24,
              urgency: "normal",
            });
            enviados.push(s.id);
          } catch (err) {
            const status = (err as { statusCode?: number }).statusCode;
            if (status === 404 || status === 410) mortos.push(s.id);
            else console.error("Falha ao enviar push:", status, (err as Error).message);
          }
        })
      );
    }
    if (mortos.length) await query(`DELETE FROM push_inscricoes WHERE id = ANY($1::uuid[])`, [mortos]);
    if (enviados.length) await query(`UPDATE push_inscricoes SET ultimo_envio_em = now() WHERE id = ANY($1::uuid[])`, [enviados]);
    return enviados.length;
  } catch (err) {
    console.error("Falha ao enviar notificações push:", err);
    return 0;
  }
}

/** Trecho SQL "este usuário recebe algum aviso" (WhatsApp ou push), pra usar
 * nos filtros de destinatários dos avisos. `u` = alias de usuarios. */
export const SQL_RECEBE_AVISO = `(u.whatsapp_avisos OR EXISTS (SELECT 1 FROM push_inscricoes pi WHERE pi.usuario_id = u.id))`;
