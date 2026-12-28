import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { query, queryOne } from "@/lib/db";
import {
  CORTE_EMAIL_CONFIRMADO,
  LIMITES,
  MOEDAS,
  chaveMesAnterior,
  periodoDaChave,
  premioDoMes,
  resultadoDoMesFechado,
  elegivelMes,
  elegivelTrimestre,
  periodoMes,
  periodoTrimestre,
  primeiroNome,
  type Periodo,
} from "@/lib/moedas";

export const COOKIE_INDICACAO = "getfesta_ref";

/** Só empresas, profissionais e clientes participam; admin não. */
const TIPOS_PARTICIPANTES = ["empresa", "profissional", "cliente"] as const;
export type TipoParticipante = (typeof TIPOS_PARTICIPANTES)[number];
export function participaDasMoedas(tipo: string | undefined | null): tipo is TipoParticipante {
  return !!tipo && (TIPOS_PARTICIPANTES as readonly string[]).includes(tipo);
}

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

function gerarCodigo() {
  let c = "";
  const bytes = crypto.randomBytes(8);
  for (const b of bytes) c += ALFABETO[b % ALFABETO.length];
  return c;
}

export function hashIp(ip: string) {
  return crypto.createHash("sha256").update(`${ip}|${process.env.SESSION_SECRET ?? "dev"}`).digest("hex");
}

async function ipDaRequisicao(): Promise<string | null> {
  try {
    const h = await headers();
    const xff = h.get("x-forwarded-for");
    return (xff ? xff.split(",")[0].trim() : h.get("x-real-ip")) || null;
  } catch {
    return null;
  }
}

export async function getCodigoIndicacao(usuarioId: string): Promise<string> {
  const atual = await queryOne<{ codigo_indicacao: string | null }>(`SELECT codigo_indicacao FROM usuarios WHERE id = $1`, [usuarioId]);
  if (atual?.codigo_indicacao) return atual.codigo_indicacao;
  for (let i = 0; i < 6; i++) {
    const codigo = gerarCodigo();
    try {
      const r = await queryOne<{ codigo_indicacao: string }>(
        `UPDATE usuarios SET codigo_indicacao = $2 WHERE id = $1 AND codigo_indicacao IS NULL RETURNING codigo_indicacao`,
        [usuarioId, codigo]
      );
      if (r) return r.codigo_indicacao;
      const de_novo = await queryOne<{ codigo_indicacao: string }>(`SELECT codigo_indicacao FROM usuarios WHERE id = $1`, [usuarioId]);
      if (de_novo?.codigo_indicacao) return de_novo.codigo_indicacao;
    } catch {
      // colisão de código (índice único): tenta outro
    }
  }
  throw new Error("Não foi possível gerar o código de indicação");
}

/** Chamado logo depois de criar uma conta: guarda o hash do IP e, se o visitante
 * chegou por um link /r/CODIGO, quem indicou. Nunca derruba o cadastro. */
export async function registrarOrigemDoCadastro(novoUsuarioId: string) {
  try {
    const ip = await ipDaRequisicao();
    const store = await cookies();
    const codigo = store.get(COOKIE_INDICACAO)?.value?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
    let indicador: string | null = null;
    if (codigo) {
      const r = await queryOne<{ id: string }>(
        `SELECT id FROM usuarios WHERE codigo_indicacao = $1 AND id <> $2 AND ativo = TRUE AND banido = FALSE`,
        [codigo, novoUsuarioId]
      );
      indicador = r?.id ?? null;
    }
    await query(`UPDATE usuarios SET cadastro_ip_hash = $2, indicado_por = $3 WHERE id = $1`, [
      novoUsuarioId,
      ip ? hashIp(ip) : null,
      indicador,
    ]);
    if (codigo) store.delete(COOKIE_INDICACAO);
  } catch (e) {
    console.error("[moedas] registrarOrigemDoCadastro", e);
  }
}

type Candidato = {
  indicado_id: string;
  indicador_id: string;
  indicado_ip: string | null;
  indicador_ip: string | null;
  ativado: boolean;
  tem_cadastro: boolean;
  tem_ativacao: boolean;
};

/** Profissional selecionado cuja empresa nunca enviou o feedback: depois de
 * LIMITES.diasSelecaoSemFeedback dias do evento, a moeda da seleção é paga mesmo assim
 * (a moeda de feedback continua dependendo do feedback). Só vagas de seleções feitas desde
 * a estreia da Guilda. Idempotente (índice único). */
async function sincronizarSelecoesSemFeedback() {
  try {
    const pendentes = await query<{ vaga_id: string; profissional_id: string }>(
      `SELECT vc.vaga_id, vc.profissional_id
         FROM vaga_candidaturas vc
         JOIN vagas_profissionais v ON v.id = vc.vaga_id
        WHERE vc.status = 'selecionado'
          AND vc.criado_em >= '2026-12-09T00:00:00-03:00'
          AND v.data_evento + $1::int <= (now() AT TIME ZONE 'America/Sao_Paulo')::date
          AND NOT EXISTS (SELECT 1 FROM moedas_lancamentos l
                           WHERE l.usuario_id = vc.profissional_id AND l.tipo = 'vaga_selecionada' AND l.ref_texto = vc.vaga_id::text)
        LIMIT 200`,
      [LIMITES.diasSelecaoSemFeedback]
    );
    for (const p of pendentes) {
      await premiarMoedaDeVaga(p.profissional_id, "vaga_selecionada", p.vaga_id, p.vaga_id, MOEDAS.selecionadoVaga);
    }
  } catch (e) {
    console.error("Falha ao pagar seleções sem feedback:", e);
  }
}

let ultimaSincronizacao = 0;

/** Transforma indicações em moedas (idempotente, índices únicos garantem 1 vez).
 * Regras anti-fraude: indicador e indicado na mesma rede não contam; só o 1º indicado
 * de cada rede conta por indicador; teto de indicados por mês; carência antes do ranking. */
export async function sincronizarIndicacoes(forcar = false) {
  if (!forcar && Date.now() - ultimaSincronizacao < 60_000) return;
  ultimaSincronizacao = Date.now();
  await sincronizarSelecoesSemFeedback();

  const candidatos = await query<Candidato>(
    `SELECT u.id AS indicado_id, u.indicado_por AS indicador_id, u.cadastro_ip_hash AS indicado_ip, r.cadastro_ip_hash AS indicador_ip,
       CASE u.tipo
         WHEN 'cliente' THEN EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = u.id)
         WHEN 'empresa' THEN EXISTS (SELECT 1 FROM empresas e WHERE e.usuario_id = u.id AND e.perfil_reivindicado)
         WHEN 'profissional' THEN EXISTS (SELECT 1 FROM profissional_categorias pc WHERE pc.profissional_id = u.id)
              AND EXISTS (SELECT 1 FROM profissionais p2 WHERE p2.usuario_id = u.id AND p2.bairro_id IS NOT NULL)
         ELSE FALSE END AS ativado,
       EXISTS (SELECT 1 FROM moedas_lancamentos l WHERE l.usuario_id = u.indicado_por AND l.tipo = 'indicacao_cadastro' AND l.ref_usuario = u.id) AS tem_cadastro,
       EXISTS (SELECT 1 FROM moedas_lancamentos l WHERE l.usuario_id = u.indicado_por AND l.tipo = 'indicacao_ativacao' AND l.ref_usuario = u.id) AS tem_ativacao
     FROM usuarios u
     JOIN usuarios r ON r.id = u.indicado_por
     WHERE u.indicado_por IS NOT NULL AND u.email_verificado = TRUE AND u.ativo = TRUE AND u.banido = FALSE
       AND r.tipo IN ('empresa','profissional','cliente') AND r.ativo = TRUE AND r.banido = FALSE AND r.moedas_bloqueado = FALSE
       AND u.criado_em > now() - interval '120 days'
     ORDER BY u.criado_em, u.id`
  );

  const carencia = `now() + interval '${LIMITES.carenciaIndicacaoDias} days'`;
  for (const c of candidatos) {
    // mesma rede (IP) que quem indicou: provável autoindicação
    if (c.indicado_ip && c.indicador_ip && c.indicado_ip === c.indicador_ip) continue;

    if (!c.tem_cadastro) {
      // só o 1º indicado de cada rede conta por indicador
      if (c.indicado_ip) {
        const repetido = await queryOne(
          `SELECT 1 FROM moedas_lancamentos l JOIN usuarios i ON i.id = l.ref_usuario
            WHERE l.usuario_id = $1 AND l.tipo = 'indicacao_cadastro' AND i.cadastro_ip_hash = $2 AND i.id <> $3`,
          [c.indicador_id, c.indicado_ip, c.indicado_id]
        );
        if (repetido) continue;
      }
      // teto mensal de indicados
      const noMes = await queryOne<{ n: string }>(
        `SELECT count(*) AS n FROM moedas_lancamentos
          WHERE usuario_id = $1 AND tipo = 'indicacao_cadastro' AND dia >= $2::date AND dia < $3::date`,
        [c.indicador_id, periodoMes().inicio, periodoMes().fim]
      );
      if (Number(noMes?.n ?? 0) >= LIMITES.indicadosPorMes) continue;
      await query(
        `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_usuario, liberar_em)
         VALUES ($1, 'indicacao_cadastro', $2, $3, ${carencia}) ON CONFLICT DO NOTHING`,
        [c.indicador_id, MOEDAS.indicacaoCadastro, c.indicado_id]
      );
      c.tem_cadastro = true;
    }
    if (c.tem_cadastro && c.ativado && !c.tem_ativacao) {
      await query(
        `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_usuario, liberar_em)
         VALUES ($1, 'indicacao_ativacao', $2, $3, ${carencia}) ON CONFLICT DO NOTHING`,
        [c.indicador_id, MOEDAS.indicacaoAtivacao, c.indicado_id]
      );
    }
  }
}

type TipoMoedaVaga = "vaga_selecionada" | "feedback_dado" | "feedback_recebido";

/** Uma moeda de vaga: 1 por evento e por pessoa (a chave é tipo + ref). Só entra no ranking
 * a partir do dia seguinte ao evento. Nunca lança erro: a ação da vaga não pode falhar por causa das moedas. */
async function premiarMoedaDeVaga(usuarioId: string, tipo: TipoMoedaVaga, ref: string, vagaId: string, pontos: number): Promise<void> {
  try {
    const conta = await queryOne(
      `SELECT 1 FROM usuarios WHERE id = $1 AND tipo IN ('profissional','empresa') AND ativo = TRUE AND banido = FALSE AND moedas_bloqueado = FALSE`,
      [usuarioId]
    );
    if (!conta) return;
    const mes = periodoMes();
    const tiposDoTeto = tipo === "vaga_selecionada" ? ["vaga_selecionada"] : ["feedback_dado", "feedback_recebido"];
    const teto = tipo === "vaga_selecionada" ? LIMITES.selecoesPorMes : LIMITES.feedbacksPorMes;
    const noMes = await queryOne<{ n: string }>(
      `SELECT count(*) AS n FROM moedas_lancamentos
        WHERE usuario_id = $1 AND tipo = ANY($2::text[]) AND dia >= $3::date AND dia < $4::date`,
      [usuarioId, tiposDoTeto, mes.inicio, mes.fim]
    );
    if (Number(noMes?.n ?? 0) >= teto) return;
    await query(
      `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto, liberar_em)
       VALUES ($1, $2, $3, $4,
         GREATEST(now(), COALESCE((SELECT ((data_evento + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo') FROM vagas_profissionais WHERE id = $5::uuid), now())))
       ON CONFLICT DO NOTHING`,
      [usuarioId, tipo, pontos, ref, vagaId]
    );
  } catch (e) {
    console.error("Falha ao dar moeda de vaga:", e);
  }
}

/** Fecha o ciclo de uma vaga com um profissional e paga as moedas. Só paga quando
 * (1) o profissional continua selecionado e (2) a empresa já enviou o feedback dele.
 * O evento ter passado vale pela data de liberação (dia seguinte ao evento).
 * Pode ser chamada de novo a qualquer momento (cada moeda é paga uma única vez):
 * é chamada quando a empresa envia o feedback e quando o profissional envia o dele.
 * Paga: profissional selecionado (+1), feedback recebido (+1), empresa enviou feedback (+1)
 * e, se já enviou, profissional enviou feedback da empresa (+1). */
export async function concluirCicloVaga(vagaId: string, profissionalId: string): Promise<void> {
  try {
    const ciclo = await queryOne<{ empresa_id: string; selecionado: boolean; feedback_empresa: boolean; feedback_prof: boolean }>(
      `SELECT v.empresa_id,
              EXISTS (SELECT 1 FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.profissional_id = $2 AND vc.status = 'selecionado') AS selecionado,
              EXISTS (SELECT 1 FROM avaliacoes_profissional a WHERE a.vaga_id = v.id AND a.profissional_id = $2) AS feedback_empresa,
              EXISTS (SELECT 1 FROM avaliacoes_empresa_profissional b WHERE b.vaga_id = v.id AND b.profissional_id = $2) AS feedback_prof
         FROM vagas_profissionais v WHERE v.id = $1`,
      [vagaId, profissionalId]
    );
    if (!ciclo || !ciclo.selecionado || !ciclo.feedback_empresa) return;
    await premiarMoedaDeVaga(profissionalId, "vaga_selecionada", vagaId, vagaId, MOEDAS.selecionadoVaga);
    await premiarMoedaDeVaga(profissionalId, "feedback_recebido", vagaId, vagaId, MOEDAS.feedbackRecebido);
    await premiarMoedaDeVaga(ciclo.empresa_id, "feedback_dado", `${vagaId}:${profissionalId}`, vagaId, MOEDAS.feedbackDado);
    if (ciclo.feedback_prof) await premiarMoedaDeVaga(profissionalId, "feedback_dado", vagaId, vagaId, MOEDAS.feedbackDado);
  } catch (e) {
    console.error("Falha ao fechar o ciclo de moedas da vaga:", e);
  }
}

/** A empresa desfez a seleção (ou o profissional desistiu): tira a moeda (apaga se ainda estava na carência, senão estorna). */
export async function retirarPremioSelecaoVaga(profissionalId: string, vagaId: string): Promise<void> {
  try {
    const apagou = await query(
      `DELETE FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'vaga_selecionada' AND ref_texto = $2 AND liberar_em > now() RETURNING id`,
      [profissionalId, vagaId]
    );
    if (apagou.length > 0) return;
    const existe = await queryOne(`SELECT 1 FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'vaga_selecionada' AND ref_texto = $2`, [profissionalId, vagaId]);
    if (!existe) return;
    await query(
      `INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto, observacao) VALUES ($1, 'estorno', $2, $3, 'Seleção em vaga desfeita')`,
      [profissionalId, -MOEDAS.selecionadoVaga, vagaId]
    );
  } catch (e) {
    console.error("Falha ao retirar moeda por seleção em vaga:", e);
  }
}

/** Cláusula comum: só moedas aprovadas e já liberadas, de contas em dia. */
const CONTA_VALIDA = `u.ativo = TRUE AND u.banido = FALSE AND u.moedas_bloqueado = FALSE`;
const MOEDA_VALIDA = `l.status = 'aprovado' AND l.liberar_em <= now()`;

export type LinhaRankingMoedas = {
  usuarioId: string;
  tipo: TipoParticipante;
  nome: string; // empresa: nome fantasia; pessoa: só o primeiro nome
  total: number;
  posicao: number;
  elegivel: boolean;
  mesesComMinimo?: number;
};

type LinhaBruta = { usuario_id: string; tipo: TipoParticipante; nome: string; total: string; meses_ok: string | null };

const NOME_SQL = `COALESCE(e.nome_fantasia, p.nome, c.nome, 'Participante')`;
const JOINS_NOME = `LEFT JOIN empresas e ON e.usuario_id = u.id LEFT JOIN profissionais p ON p.usuario_id = u.id LEFT JOIN clientes c ON c.usuario_id = u.id`;

function nomePublico(tipo: TipoParticipante, nome: string) {
  return tipo === "empresa" ? nome : primeiroNome(nome);
}

export async function listRankingMoedas(periodo: Periodo, opts: { limite?: number; trimestre?: boolean } = {}): Promise<LinhaRankingMoedas[]> {
  const linhas = await query<LinhaBruta>(
    `SELECT u.id AS usuario_id, u.tipo, ${NOME_SQL} AS nome, sum(l.pontos) AS total,
       (SELECT count(*) FROM (
          SELECT date_trunc('month', l2.dia) AS mes FROM moedas_lancamentos l2
           WHERE l2.usuario_id = u.id AND l2.status = 'aprovado' AND l2.liberar_em <= now()
             AND l2.dia >= $1::date AND l2.dia < $2::date
           GROUP BY 1 HAVING sum(l2.pontos) >= $3) m) AS meses_ok
     FROM moedas_lancamentos l
     JOIN usuarios u ON u.id = l.usuario_id
     ${JOINS_NOME}
     WHERE ${MOEDA_VALIDA} AND ${CONTA_VALIDA} AND l.dia >= $1::date AND l.dia < $2::date
     GROUP BY u.id, u.tipo, e.nome_fantasia, p.nome, c.nome
     HAVING sum(l.pontos) > 0
     ORDER BY sum(l.pontos) DESC, max(l.criado_em) ASC
     LIMIT $4`,
    [periodo.inicio, periodo.fim, LIMITES.minimoMes, opts.limite ?? 50]
  );
  return linhas.map((l, i) => {
    const total = Number(l.total);
    const meses = Number(l.meses_ok ?? 0);
    return {
      usuarioId: l.usuario_id,
      tipo: l.tipo,
      nome: nomePublico(l.tipo, l.nome),
      total,
      posicao: i + 1,
      elegivel: opts.trimestre ? elegivelTrimestre(total, meses) : elegivelMes(total),
      mesesComMinimo: meses,
    };
  });
}

export type ResumoMoedas = {
  mes: Periodo;
  trimestre: Periodo;
  totalMes: number;
  totalTrimestre: number;
  pendentes: number; // aprovadas mas em carência + posts aguardando análise
  posicaoMes: number | null;
  lider: { nome: string; total: number } | null;
  indicados: number;
  /** moedas confirmadas na vida toda (define o nível) */
  totalGeral: number;
};

export async function getResumoMoedas(usuarioId: string): Promise<ResumoMoedas> {
  await sincronizarIndicacoes();
  const mes = periodoMes();
  const trimestre = periodoTrimestre();
  const soma = async (p: Periodo) =>
    Number(
      (
        await queryOne<{ s: string | null }>(
          `SELECT sum(pontos) AS s FROM moedas_lancamentos l
            WHERE l.usuario_id = $1 AND ${MOEDA_VALIDA} AND l.dia >= $2::date AND l.dia < $3::date`,
          [usuarioId, p.inicio, p.fim]
        )
      )?.s ?? 0
    );
  const [totalMes, totalTrimestre, pend, ranking, ind, geral] = await Promise.all([
    soma(mes),
    soma(trimestre),
    queryOne<{ s: string | null }>(
      `SELECT sum(pontos) AS s FROM moedas_lancamentos l
        WHERE l.usuario_id = $1 AND l.status IN ('pendente','aprovado') AND NOT (${MOEDA_VALIDA}) AND l.dia >= $2::date AND l.dia < $3::date`,
      [usuarioId, mes.inicio, mes.fim]
    ),
    listRankingMoedas(mes, { limite: 500 }),
    queryOne<{ n: string }>(`SELECT count(*) AS n FROM usuarios WHERE indicado_por = $1`, [usuarioId]),
    queryOne<{ s: string | null }>(`SELECT sum(pontos) AS s FROM moedas_lancamentos l WHERE l.usuario_id = $1 AND ${MOEDA_VALIDA}`, [usuarioId]),
  ]);
  const minha = ranking.find((r) => r.usuarioId === usuarioId);
  return {
    mes,
    trimestre,
    totalMes,
    totalTrimestre,
    pendentes: Number(pend?.s ?? 0),
    posicaoMes: minha?.posicao ?? null,
    lider: ranking[0] ? { nome: ranking[0].nome, total: ranking[0].total } : null,
    indicados: Number(ind?.n ?? 0),
    totalGeral: Math.max(0, Number(geral?.s ?? 0)),
  };
}

export type Lancamento = {
  id: string;
  tipo: string;
  pontos: number;
  status: string;
  observacao: string | null;
  ref_texto: string | null;
  criado_em: string;
  liberar_em: string;
};

export async function listLancamentos(usuarioId: string, limite = 30) {
  return query<Lancamento>(
    `SELECT id, tipo, pontos, status, observacao, ref_texto, criado_em, liberar_em
       FROM moedas_lancamentos WHERE usuario_id = $1 ORDER BY criado_em DESC LIMIT $2`,
    [usuarioId, limite]
  );
}

export type PostPendente = {
  id: string;
  usuario_id: string;
  nome: string;
  tipo: string;
  ref_texto: string;
  criado_em: string;
};

export async function listPostsPendentes() {
  return query<PostPendente>(
    `SELECT l.id, l.usuario_id, ${NOME_SQL} AS nome, u.tipo, l.ref_texto, l.criado_em
       FROM moedas_lancamentos l JOIN usuarios u ON u.id = l.usuario_id ${JOINS_NOME}
      WHERE l.tipo = 'post_instagram' AND l.status = 'pendente' ORDER BY l.criado_em`
  );
}

export type SinaisAdmin = {
  usuarioId: string;
  dias_conta: number;
  indicados: number;
  indicados_mesma_rede: number;
  bloqueado: boolean;
  email_verificado: boolean;
};

/** Sinais pra revisar quem lidera antes de entregar prêmio. */
export async function sinaisParaRevisao(usuarioIds: string[]): Promise<Map<string, SinaisAdmin>> {
  if (usuarioIds.length === 0) return new Map();
  const linhas = await query<{
    id: string;
    dias_conta: number;
    indicados: string;
    mesma_rede: string;
    moedas_bloqueado: boolean;
    email_verificado: boolean;
  }>(
    `SELECT u.id, floor(extract(epoch FROM now() - u.criado_em) / 86400)::int AS dias_conta,
       (SELECT count(*) FROM usuarios i WHERE i.indicado_por = u.id) AS indicados,
       (SELECT count(*) FROM usuarios i WHERE i.indicado_por = u.id AND i.cadastro_ip_hash IS NOT NULL AND i.cadastro_ip_hash = u.cadastro_ip_hash) AS mesma_rede,
       u.moedas_bloqueado, u.email_verificado
     FROM usuarios u WHERE u.id = ANY($1::uuid[])`,
    [usuarioIds]
  );
  return new Map(
    linhas.map((l) => [
      l.id,
      {
        usuarioId: l.id,
        dias_conta: l.dias_conta,
        indicados: Number(l.indicados),
        indicados_mesma_rede: Number(l.mesma_rede),
        bloqueado: l.moedas_bloqueado,
        email_verificado: l.email_verificado,
      },
    ])
  );
}

/** Conta nova (criada depois da estreia) que ainda não confirmou o e-mail: não ganha moedas até confirmar. */
export async function precisaConfirmarEmail(usuarioId: string): Promise<boolean> {
  const r = await queryOne<{ pendente: boolean }>(
    `SELECT (NOT email_verificado AND criado_em >= $2::timestamptz) AS pendente FROM usuarios WHERE id = $1`,
    [usuarioId, CORTE_EMAIL_CONFIRMADO]
  );
  return !!r?.pendente;
}

export type VencedoresDoMes = {
  /** ex.: "dezembro de 2026" */
  mes: string;
  vencedores: { posicao: number; nome: string; premio: string }[];
};

async function lerVencedoresDoMesAnterior(): Promise<VencedoresDoMes | null> {
  const chave = chaveMesAnterior();
  const premio = premioDoMes(chave);
  if (!premio || !resultadoDoMesFechado(chave)) return null;
  const periodo = periodoDaChave(chave);
  const ranking = await listRankingMoedas(periodo, { limite: 20 });
  // só quem fez o mínimo de moedas do mês concorre ao prêmio
  const elegiveis = ranking.filter((r) => r.elegivel).slice(0, premio.colocacoes.length);
  if (elegiveis.length === 0) return null;
  return {
    mes: periodo.rotulo,
    vencedores: elegiveis.map((r, i) => ({ posicao: i + 1, nome: r.nome, premio: premio.colocacoes[i].replace(/^[^:]+:\s*/, "") })),
  };
}

/** Vencedores do mês que acabou (primeiros nomes), a partir de 4 dias depois do fim do mês. Cache de 1 hora. */
export const getVencedoresMesAnterior = unstable_cache(lerVencedoresDoMesAnterior, ["vencedores-mes-anterior"], { revalidate: 3600, tags: ["moedas-vencedores"] });
