import { query } from "@/lib/db";
import { conflitoAgenda } from "@/lib/data/disponibilidade";

export type Freela = {
  profissional_id: string;
  slug: string;
  nome: string;
  foto: string | null;
  telefone: string | null;
  funcoes: string[];
  categoria_ids: number[];
  nota_media: number | null;
  total_avaliacoes: number;
  /** quantas vezes esta empresa já escolheu o profissional */
  trabalhos_juntos: number;
};

const FREELA_SELECT = `
  SELECT p.usuario_id AS profissional_id, p.slug, p.nome,
         CASE WHEN p.foto_perfil_url LIKE 'data:%' THEN '/api/profissional/' || p.usuario_id || '/foto?v=' || length(p.foto_perfil_url)
              ELSE p.foto_perfil_url END AS foto,
         u.telefone,
         COALESCE((SELECT array_agg(cp.nome ORDER BY cp.nome) FROM profissional_categorias pc JOIN categorias_profissionais cp ON cp.id = pc.categoria_id WHERE pc.profissional_id = p.usuario_id), ARRAY[]::text[]) AS funcoes,
         COALESCE((SELECT array_agg(pc.categoria_id) FROM profissional_categorias pc WHERE pc.profissional_id = p.usuario_id), ARRAY[]::int[]) AS categoria_ids,
         (SELECT ROUND(AVG(ap.nota)::numeric, 1)::float FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS nota_media,
         (SELECT COUNT(*)::int FROM avaliacoes_profissional ap WHERE ap.profissional_id = p.usuario_id) AS total_avaliacoes,
         (SELECT COUNT(*)::int FROM vaga_candidaturas vc JOIN vagas_profissionais v ON v.id = vc.vaga_id
           WHERE v.empresa_id = f.empresa_id AND vc.profissional_id = p.usuario_id AND vc.status = 'selecionado') AS trabalhos_juntos
    FROM empresa_freelas f
    JOIN profissionais p ON p.usuario_id = f.profissional_id
    JOIN usuarios u ON u.id = p.usuario_id AND u.ativo AND NOT u.banido`;

export async function listMeusFreelas(empresaId: string): Promise<Freela[]> {
  return query<Freela>(`${FREELA_SELECT} WHERE f.empresa_id = $1 ORDER BY trabalhos_juntos DESC, p.nome`, [empresaId]);
}

export async function idsDosFreelas(empresaId: string): Promise<Set<string>> {
  const rows = await query<{ profissional_id: string }>(`SELECT profissional_id FROM empresa_freelas WHERE empresa_id = $1`, [empresaId]);
  return new Set(rows.map((r) => r.profissional_id));
}

export type FreelaParaVaga = Freela & { convidado: boolean; candidatou: boolean; ocupado: boolean };

/** Freelas da empresa que atuam na função da vaga, com o estado do convite e se estão livres na data. */
export async function listFreelasParaVaga(vaga: { id: string; categoria_profissional_id: number; data_evento: string; hora_inicio: string; duracao_horas: string }, empresaId: string): Promise<FreelaParaVaga[]> {
  const todos = await listMeusFreelas(empresaId);
  const compat = todos.filter((f) => f.categoria_ids.includes(vaga.categoria_profissional_id));
  if (compat.length === 0) return [];
  const [convites, candidatos] = await Promise.all([
    query<{ profissional_id: string }>(`SELECT profissional_id FROM vaga_convites WHERE vaga_id = $1`, [vaga.id]),
    query<{ profissional_id: string }>(`SELECT profissional_id FROM vaga_candidaturas WHERE vaga_id = $1`, [vaga.id]),
  ]);
  const conv = new Set(convites.map((c) => c.profissional_id));
  const cand = new Set(candidatos.map((c) => c.profissional_id));
  const dia = new Date(vaga.data_evento).toISOString().slice(0, 10);
  const ini = vaga.hora_inicio.slice(0, 5);
  const [h, m] = ini.split(":").map(Number);
  const fimMin = (h * 60 + m + Math.round(Number(vaga.duracao_horas) * 60)) % (24 * 60);
  const fim = `${String(Math.floor(fimMin / 60)).padStart(2, "0")}:${String(fimMin % 60).padStart(2, "0")}`;
  return Promise.all(
    compat.map(async (f) => ({
      ...f,
      convidado: conv.has(f.profissional_id),
      candidatou: cand.has(f.profissional_id),
      ocupado: !!(await conflitoAgenda(f.profissional_id, dia, ini, fim, { ignorarVagaId: vaga.id })),
    }))
  );
}
