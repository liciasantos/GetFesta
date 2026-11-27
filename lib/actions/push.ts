"use server";

import { z } from "zod";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { enviarPush, pushConfigurado } from "@/lib/push";

const InscricaoSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

type Resultado = { ok: true } | { error: string };

/** Guarda a inscrição deste aparelho para o usuário logado. Se o aparelho
 * já estava com outra conta, passa a ser desta. */
export async function inscreverPush(inscricao: unknown, userAgent: string): Promise<Resultado> {
  const session = await getSession();
  if (!session) return { error: "Entre na sua conta para ativar as notificações." };
  if (!pushConfigurado()) return { error: "As notificações ainda não estão disponíveis." };
  const parsed = InscricaoSchema.safeParse(inscricao);
  if (!parsed.success) return { error: "Não foi possível ativar neste aparelho." };
  const { endpoint, keys } = parsed.data;
  await query(
    `INSERT INTO push_inscricoes (usuario_id, endpoint, p256dh, auth, user_agent)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (endpoint) DO UPDATE
       SET usuario_id = EXCLUDED.usuario_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, user_agent = EXCLUDED.user_agent`,
    [session.usuarioId, endpoint, keys.p256dh, keys.auth, userAgent.slice(0, 300)]
  );
  return { ok: true };
}

export async function cancelarPush(endpoint: string): Promise<Resultado> {
  const session = await getSession();
  if (!session) return { ok: true };
  await query(`DELETE FROM push_inscricoes WHERE endpoint = $1 AND usuario_id = $2`, [endpoint, session.usuarioId]);
  return { ok: true };
}

/** "Enviar teste" - só para os aparelhos do próprio usuário. */
export async function enviarPushTeste(): Promise<Resultado> {
  const session = await getSession();
  if (!session) return { error: "Entre na sua conta." };
  const n = await enviarPush([session.usuarioId], {
    titulo: "🎈 Notificações ativadas!",
    texto: "É assim que a GetFesta vai te avisar de vagas, pedidos e candidatos.",
    url: "/baixar-app",
    tag: "teste",
  });
  return n > 0 ? { ok: true } : { error: "Nenhum aparelho com notificações ativas foi encontrado." };
}
