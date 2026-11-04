import { query, queryOne } from "@/lib/db";
import type { ContextoFeedback } from "@/lib/feedback";

/** Se o usuário já respondeu (em qualquer aparelho) a pergunta rápida deste
 * contexto - aí ela não aparece mais. */
export async function jaRespondeuFeedback(usuarioId: string, contexto: ContextoFeedback): Promise<boolean> {
  const r = await queryOne<{ ok: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM feedbacks WHERE usuario_id = $1 AND contexto = $2) AS ok`,
    [usuarioId, contexto]
  );
  return !!r?.ok;
}

export type FeedbackAdmin = {
  id: string;
  perfil: string;
  tipo: string;
  nota: number | null;
  nota_nps: number | null;
  mensagem: string | null;
  desejo: string | null;
  contexto: string | null;
  pagina: string | null;
  dispositivo: string | null;
  status: string;
  nota_admin: string | null;
  quando: string;
  nome: string;
  email: string | null;
};

export async function listFeedbacksAdmin(filtros: { status?: string; tipo?: string; perfil?: string }): Promise<FeedbackAdmin[]> {
  const cond: string[] = [];
  const params: string[] = [];
  if (filtros.status) {
    params.push(filtros.status);
    cond.push(`f.status = $${params.length}`);
  }
  if (filtros.tipo) {
    params.push(filtros.tipo);
    cond.push(`f.tipo = $${params.length}`);
  }
  if (filtros.perfil) {
    params.push(filtros.perfil);
    cond.push(`f.perfil = $${params.length}`);
  }
  return query<FeedbackAdmin>(
    `SELECT f.id::text, f.perfil, f.tipo, f.nota, f.nota_nps, f.mensagem, f.desejo, f.contexto, f.pagina, f.dispositivo, f.status, f.nota_admin,
            to_char(f.criado_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YY HH24:MI') AS quando,
            COALESCE(e.nome_fantasia, p.nome, c.nome, u.email, 'Conta excluída') AS nome, u.email
       FROM feedbacks f
       LEFT JOIN usuarios u ON u.id = f.usuario_id
       LEFT JOIN empresas e ON e.usuario_id = f.usuario_id
       LEFT JOIN profissionais p ON p.usuario_id = f.usuario_id
       LEFT JOIN clientes c ON c.usuario_id = f.usuario_id
      ${cond.length ? `WHERE ${cond.join(" AND ")}` : ""}
      ORDER BY f.criado_em DESC
      LIMIT 200`,
    params
  );
}

export async function resumoFeedbacks(): Promise<{
  novos: number;
  total30: number;
  media30: number | null;
  porContexto: { contexto: string; media: number; n: number }[];
  pesquisa: { n: number; nps: number | null; promotores: number; neutros: number; detratores: number; ideias: number };
}> {
  const [r, porContexto, pesq] = await Promise.all([
    queryOne<{ novos: number; total30: number; media30: string | null }>(
      `SELECT count(*) FILTER (WHERE status = 'novo')::int AS novos,
              count(*) FILTER (WHERE criado_em > now() - interval '30 days')::int AS total30,
              round(avg(nota) FILTER (WHERE criado_em > now() - interval '30 days'), 1)::text AS media30
         FROM feedbacks`
    ),
    query<{ contexto: string; media: string; n: number }>(
      `SELECT contexto, round(avg(nota), 1)::text AS media, count(*)::int AS n
         FROM feedbacks WHERE contexto IS NOT NULL AND nota IS NOT NULL
        GROUP BY contexto ORDER BY contexto`
    ),
    queryOne<{ n: number; promotores: number; neutros: number; detratores: number; ideias: number }>(
      `SELECT count(*)::int AS n,
              count(*) FILTER (WHERE nota_nps >= 9)::int AS promotores,
              count(*) FILTER (WHERE nota_nps BETWEEN 7 AND 8)::int AS neutros,
              count(*) FILTER (WHERE nota_nps <= 6)::int AS detratores,
              count(*) FILTER (WHERE desejo IS NOT NULL)::int AS ideias
         FROM feedbacks WHERE nota_nps IS NOT NULL`
    ),
  ]);
  const n = pesq?.n ?? 0;
  return {
    novos: r?.novos ?? 0,
    total30: r?.total30 ?? 0,
    media30: r?.media30 ? Number(r.media30) : null,
    porContexto: porContexto.map((c) => ({ contexto: c.contexto, media: Number(c.media), n: c.n })),
    pesquisa: {
      n,
      // NPS = % de promotores (9-10) menos % de detratores (0-6), de -100 a 100
      nps: n ? Math.round(((pesq!.promotores - pesq!.detratores) / n) * 100) : null,
      promotores: pesq?.promotores ?? 0,
      neutros: pesq?.neutros ?? 0,
      detratores: pesq?.detratores ?? 0,
      ideias: pesq?.ideias ?? 0,
    },
  };
}
