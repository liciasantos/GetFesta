import { query } from "@/lib/db";

export type BloqueioDisponibilidade = {
  id: string;
  data: string;
  horaInicio: string | null;
  horaFim: string | null;
  observacao: string | null;
  /** bloqueio criado ao ser escolhido numa vaga - o calendário mostra o nome
   * da vaga no lugar de "Indisponível" (a nota do profissional tem prioridade) */
  vaga?: { nome: string; empresa: string } | null;
};

/** Bloqueios futuros (a partir de hoje) que o profissional marcou no
 * calendário próprio - substitui a integração via Google Agenda/.ics.
 * horaInicio/horaFim nulos = dia inteiro indisponível; preenchidos = só
 * aquele intervalo do dia. observacao é uma nota livre e opcional. */
export async function listBloqueiosIndisponibilidade(profissionalId: string): Promise<BloqueioDisponibilidade[]> {
  const rows = await query<{
    id: string;
    data: string;
    hora_inicio: string | null;
    hora_fim: string | null;
    observacao: string | null;
    vaga_nome: string | null;
    empresa_nome: string | null;
  }>(
    `SELECT b.id, b.data::text AS data,
            to_char(b.hora_inicio, 'HH24:MI') AS hora_inicio, to_char(b.hora_fim, 'HH24:MI') AS hora_fim,
            b.observacao,
            COALESCE(NULLIF(trim(v.titulo), ''), cp.nome) AS vaga_nome, e.nome_fantasia AS empresa_nome
     FROM profissional_dias_indisponiveis b
     LEFT JOIN vagas_profissionais v ON v.id = b.vaga_id
     LEFT JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
     LEFT JOIN empresas e ON e.usuario_id = v.empresa_id
     WHERE b.profissional_id = $1 AND b.data >= CURRENT_DATE
     ORDER BY b.data ASC, b.hora_inicio ASC NULLS FIRST`,
    [profissionalId]
  );
  return rows.map((r) => ({
    id: r.id,
    data: r.data,
    horaInicio: r.hora_inicio,
    horaFim: r.hora_fim,
    observacao: r.observacao,
    vaga: r.vaga_nome ? { nome: r.vaga_nome, empresa: r.empresa_nome ?? "" } : null,
  }));
}

export type ConflitoAgenda = {
  /** "vaga": já escolhido(a) para outro evento; "manual": horário que o próprio profissional marcou */
  tipo: "vaga" | "manual";
  /** "Pantera Negra (Casa de Festas Lua)" ou "indisponível" */
  descricao: string;
  /** "o dia inteiro" ou "das 14:00 às 18:00" */
  quando: string;
};

/** Primeiro compromisso da agenda do profissional que se sobrepõe ao
 * intervalo pedido nesse dia (fim null = vai até o fim do dia, ex.: evento
 * que passa da meia-noite). Um bloqueio de dia inteiro conflita com qualquer
 * horário. Base única pra impedir dois eventos no mesmo dia e horário (ver
 * lib/actions/disponibilidade.ts e lib/actions/vagas.ts). */
export async function conflitoAgenda(
  profissionalId: string,
  data: string,
  inicio: string | null,
  fim: string | null,
  opcoes: { ignorarId?: string; ignorarVagaId?: string; soVagas?: boolean } = {}
): Promise<ConflitoAgenda | null> {
  const rows = await query<{
    vaga_id: string | null;
    hora_inicio: string | null;
    hora_fim: string | null;
    vaga_nome: string | null;
    empresa_nome: string | null;
  }>(
    `SELECT b.vaga_id, to_char(b.hora_inicio, 'HH24:MI') AS hora_inicio, to_char(b.hora_fim, 'HH24:MI') AS hora_fim,
            COALESCE(NULLIF(trim(v.titulo), ''), cp.nome) AS vaga_nome, e.nome_fantasia AS empresa_nome
       FROM profissional_dias_indisponiveis b
       LEFT JOIN vagas_profissionais v ON v.id = b.vaga_id
       LEFT JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       LEFT JOIN empresas e ON e.usuario_id = v.empresa_id
      WHERE b.profissional_id = $1 AND b.data = $2::date
        AND ($3::uuid IS NULL OR b.id <> $3::uuid)
        AND ($4::uuid IS NULL OR b.vaga_id IS DISTINCT FROM $4::uuid)
        AND (NOT $5::boolean OR b.vaga_id IS NOT NULL)
        AND (
          b.hora_inicio IS NULL OR $6::time IS NULL
          OR (b.hora_inicio < COALESCE($7::time, '24:00'::time) AND b.hora_fim > $6::time)
        )
      ORDER BY (b.vaga_id IS NULL), b.hora_inicio NULLS FIRST
      LIMIT 1`,
    [profissionalId, data, opcoes.ignorarId ?? null, opcoes.ignorarVagaId ?? null, !!opcoes.soVagas, inicio, fim]
  );
  const r = rows[0];
  if (!r) return null;
  return {
    tipo: r.vaga_id ? "vaga" : "manual",
    descricao: r.vaga_id ? `${r.vaga_nome ?? "uma vaga"}${r.empresa_nome ? ` (${r.empresa_nome})` : ""}` : "indisponível",
    quando: r.hora_inicio ? `das ${r.hora_inicio} às ${r.hora_fim}` : "o dia inteiro",
  };
}
