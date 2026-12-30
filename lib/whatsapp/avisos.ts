import { query, queryOne } from "@/lib/db";
import { nomeDaVaga } from "@/lib/vaga";
import { enviarPush, SQL_RECEBE_AVISO } from "@/lib/push";
import { enfileirar, urlSite } from "./fila";

/** Monta e enfileira cada aviso de WhatsApp a partir do fato que aconteceu.
 * Chamados dentro de after() nas ações (não atrasam a resposta) e nunca
 * lançam erro - quem não ativou o WhatsApp é filtrado em enfileirar(). */

function seguro(nome: string, fn: () => Promise<unknown>) {
  return fn().catch((err) => console.error(`Falha ao montar aviso de WhatsApp (${nome}):`, err));
}

type VagaInfo = {
  id: string;
  empresa_id: string;
  titulo: string | null;
  categoria_nome: string;
  nome_fantasia: string;
  cidade_nome: string;
  data: string;
  hora: string;
};

async function vagaInfo(vagaId: string) {
  return queryOne<VagaInfo>(
    `SELECT v.id, v.empresa_id, v.titulo, cp.nome AS categoria_nome, e.nome_fantasia, ci.nome AS cidade_nome,
            to_char(v.data_evento, 'DD/MM') AS data, to_char(v.hora_inicio, 'HH24"h"MI') AS hora
       FROM vagas_profissionais v
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       JOIN empresas e ON e.usuario_id = v.empresa_id
       JOIN cidades ci ON ci.id = v.cidade_id
      WHERE v.id = $1`,
    [vagaId]
  );
}

/** Pedido de orçamento novo → empresas com a categoria e atuação no estado. */
export function avisarPedidoNovo(pedidoId: string) {
  return seguro("pedido_novo", async () => {
    const p = await queryOne<{ tipo_evento: string; data: string; cidade_nome: string; categorias: string }>(
      `SELECT p.tipo_evento, to_char(p.data_evento, 'DD/MM/YYYY') AS data, ci.nome AS cidade_nome,
              (SELECT string_agg(c.nome, ', ' ORDER BY c.nome) FROM pedido_categorias pc JOIN categorias c ON c.id = pc.categoria_id
                WHERE pc.pedido_id = p.id) AS categorias
         FROM pedidos p JOIN cidades ci ON ci.id = p.cidade_id WHERE p.id = $1`,
      [pedidoId]
    );
    if (!p) return;
    const empresas = await query<{ usuario_id: string }>(
      `SELECT e.usuario_id FROM empresas e
         JOIN usuarios u ON u.id = e.usuario_id AND ${SQL_RECEBE_AVISO}
        WHERE EXISTS (SELECT 1 FROM pedido_categorias pc
                        JOIN empresa_categorias ec ON ec.categoria_id = pc.categoria_id AND ec.empresa_id = e.usuario_id
                       WHERE pc.pedido_id = $1)
          AND EXISTS (SELECT 1 FROM empresa_areas_atuacao ea
                        JOIN cidades cea ON cea.id = ea.cidade_id
                        JOIN pedidos pp ON pp.id = $1
                        JOIN cidades cp ON cp.id = pp.cidade_id
                       WHERE ea.empresa_id = e.usuario_id AND cea.estado = cp.estado)`,
      [pedidoId]
    );
    const texto =
      `🎉 *Novo pedido de orçamento na GetFesta*\n\n` +
      `${p.tipo_evento} · ${p.data} · ${p.cidade_nome}\n` +
      (p.categorias ? `Procura: ${p.categorias}\n` : "") +
      `\nVeja os detalhes e mostre interesse:\n${urlSite()}/painel/pedidos`;
    await enfileirar(
      "pedido_novo",
      empresas.map((e) => ({ usuarioId: e.usuario_id, chave: `pedido_novo:${pedidoId}:${e.usuario_id}`, texto }))
    );
    await enviarPush(
      empresas.map((e) => e.usuario_id),
      { titulo: "🎉 Novo pedido de orçamento", texto: `${p.tipo_evento} · ${p.data} · ${p.cidade_nome}`, url: "/painel/pedidos", tag: `pedido:${pedidoId}` }
    );
  });
}

/** Vaga nova → profissionais da função, do estado e do perfil pedido. */
export function avisarVagaNova(vagaId: string) {
  return seguro("vaga_nova", async () => {
    const v = await vagaInfo(vagaId);
    if (!v) return;
    // preferências do profissional (profissional_alertas): cidades, valor mínimo e canal.
    // Sem linha salva = tudo do estado, pelos dois canais (como era antes).
    const profs = await query<{ usuario_id: string; via_whatsapp: boolean; via_push: boolean }>(
      `SELECT p.usuario_id, COALESCE(al.via_whatsapp, TRUE) AS via_whatsapp, COALESCE(al.via_push, TRUE) AS via_push
         FROM profissionais p
         JOIN usuarios u ON u.id = p.usuario_id AND ${SQL_RECEBE_AVISO}
         JOIN bairros pb ON pb.id = p.bairro_id
         JOIN cidades pci ON pci.id = pb.cidade_id
         JOIN vagas_profissionais v ON v.id = $1
         JOIN cidades ci ON ci.id = v.cidade_id
         LEFT JOIN profissional_alertas al ON al.profissional_id = p.usuario_id
        WHERE pci.estado = ci.estado
          AND (al.profissional_id IS NULL OR cardinality(al.cidades) = 0 OR v.cidade_id = ANY(al.cidades))
          AND (al.valor_minimo IS NULL OR v.valor IS NULL OR v.valor >= al.valor_minimo)
          AND (v.sexo_desejado = 'indiferente' OR v.sexo_desejado = p.sexo)
          AND EXISTS (SELECT 1 FROM profissional_categorias pc WHERE pc.profissional_id = p.usuario_id AND pc.categoria_id = v.categoria_profissional_id)`,
      [vagaId]
    );
    const texto =
      `📣 *Nova vaga para você na GetFesta*\n\n` +
      `${nomeDaVaga(v)} · ${v.nome_fantasia}\n${v.data} às ${v.hora} · ${v.cidade_nome}\n\n` +
      `Veja e candidate-se:\n${urlSite()}/vaga/${v.id}`;
    await enfileirar(
      "vaga_nova",
      profs.filter((p) => p.via_whatsapp).map((p) => ({ usuarioId: p.usuario_id, chave: `vaga_nova:${vagaId}:${p.usuario_id}`, texto }))
    );
    await enviarPush(
      profs.filter((p) => p.via_push).map((p) => p.usuario_id),
      {
        titulo: "📣 Nova vaga para você",
        texto: `${nomeDaVaga(v)} · ${v.nome_fantasia} · ${v.data} às ${v.hora} · ${v.cidade_nome}`,
        url: `/vaga/${v.id}`,
        tag: `vaga:${v.id}`,
      }
    );
  });
}

/** Profissional se candidatou → empresa dona da vaga. */
export function avisarCandidatura(vagaId: string, profissionalId: string) {
  return seguro("candidatura_nova", async () => {
    const v = await vagaInfo(vagaId);
    const prof = await queryOne<{ nome: string }>(`SELECT nome FROM profissionais WHERE usuario_id = $1`, [profissionalId]);
    if (!v || !prof) return;
    const texto =
      `🙋 *Novo candidato na sua vaga*\n\n` +
      `${prof.nome} se candidatou para ${nomeDaVaga(v)} (${v.data} às ${v.hora}).\n\n` +
      `Veja o perfil e escolha quem vai:\n${urlSite()}/painel/vagas/${v.id}`;
    await enfileirar("candidatura_nova", [{ usuarioId: v.empresa_id, chave: `candidatura:${vagaId}:${profissionalId}`, texto }]);
    await enviarPush([v.empresa_id], {
      titulo: "🙋 Novo candidato na sua vaga",
      texto: `${prof.nome} se candidatou para ${nomeDaVaga(v)} (${v.data} às ${v.hora}).`,
      url: `/painel/vagas/${v.id}`,
      tag: `candidatos:${v.id}`,
    });
  });
}

/** Empresa escolheu o profissional → profissional. */
export function avisarSelecionado(vagaId: string, profissionalId: string) {
  return seguro("vaga_selecionado", async () => {
    const v = await vagaInfo(vagaId);
    if (!v) return;
    const end = await queryOne<{ endereco: string | null }>(`SELECT endereco FROM vagas_profissionais WHERE id = $1`, [vagaId]);
    const texto =
      `✅ *Você foi escolhido(a)!*\n\n` +
      `${v.nome_fantasia} escolheu você para ${nomeDaVaga(v)}.\n${v.data} às ${v.hora} · ${v.cidade_nome}\n` +
      (end?.endereco ? `📍 ${end.endereco}\n` : "") +
      `\n` +
      `A data já foi bloqueada na sua agenda. Veja os detalhes e o contato da empresa:\n${urlSite()}/perfil-profissional?tab=vagas`;
    await enfileirar("vaga_selecionado", [
      { usuarioId: profissionalId, chave: `selecionado:${vagaId}:${profissionalId}:${Date.now()}`, texto },
    ]);
    await enviarPush([profissionalId], {
      titulo: "✅ Você foi escolhido(a)!",
      texto: `${v.nome_fantasia} escolheu você para ${nomeDaVaga(v)} · ${v.data} às ${v.hora}.`,
      url: "/perfil-profissional?tab=vagas",
    });
  });
}

/** Empresa informou/mudou o endereço do evento → profissionais selecionados. */
export function avisarEnderecoVaga(vagaId: string) {
  return seguro("vaga_endereco", async () => {
    const v = await vagaInfo(vagaId);
    const extra = await queryOne<{ endereco: string | null; endereco_instrucoes: string | null }>(
      `SELECT endereco, endereco_instrucoes FROM vagas_profissionais WHERE id = $1`,
      [vagaId]
    );
    if (!v || !extra?.endereco) return;
    const sel = await query<{ profissional_id: string }>(
      `SELECT profissional_id FROM vaga_candidaturas WHERE vaga_id = $1 AND status = 'selecionado'`,
      [vagaId]
    );
    if (sel.length === 0) return;
    const texto =
      `📍 *Endereço do evento*

` +
      `${nomeDaVaga(v)} · ${v.nome_fantasia}
${v.data} às ${v.hora}

` +
      `${extra.endereco}` +
      (extra.endereco_instrucoes ? `
${extra.endereco_instrucoes}` : "") +
      `

${urlSite()}/perfil-profissional?tab=vagas`;
    const agora = Date.now();
    await enfileirar(
      "vaga_selecionado",
      sel.map((s) => ({ usuarioId: s.profissional_id, chave: `endereco:${vagaId}:${s.profissional_id}:${agora}`, texto }))
    );
    await enviarPush(
      sel.map((s) => s.profissional_id),
      { titulo: "📍 Endereço do evento", texto: `${nomeDaVaga(v)} · ${v.data}: ${extra.endereco}`, url: "/perfil-profissional?tab=vagas", tag: `endereco:${vagaId}` }
    );
  });
}

/** Profissional escolhido desistiu → empresa. */
export function avisarDesistencia(vagaId: string, profissionalNome: string) {
  return seguro("vaga_desistencia", async () => {
    const v = await vagaInfo(vagaId);
    if (!v) return;
    const texto =
      `⚠️ *Um profissional desistiu da sua vaga*\n\n` +
      `${profissionalNome} não vai mais para ${nomeDaVaga(v)} (${v.data} às ${v.hora}). A vaga voltou a ficar aberta para novos candidatos.\n\n` +
      `${urlSite()}/painel/vagas/${v.id}`;
    await enfileirar("vaga_desistencia", [
      { usuarioId: v.empresa_id, chave: `desistencia:${vagaId}:${profissionalNome}:${Date.now()}`, texto },
    ]);
    await enviarPush([v.empresa_id], {
      titulo: "⚠️ Um profissional desistiu da sua vaga",
      texto: `${profissionalNome} não vai mais para ${nomeDaVaga(v)} (${v.data}). A vaga voltou a ficar aberta.`,
      url: `/painel/vagas/${v.id}`,
    });
  });
}

/** Lembrete na véspera: profissionais escolhidos e a empresa de cada vaga
 * de amanhã. Chave por dia → rodar várias vezes não repete o aviso. */
export async function enfileirarLembretes(): Promise<number> {
  const vagas = await query<VagaInfo & { selecionados: { id: string; nome: string }[] }>(
    `SELECT v.id, v.empresa_id, v.titulo, cp.nome AS categoria_nome, e.nome_fantasia, ci.nome AS cidade_nome,
            to_char(v.data_evento, 'DD/MM') AS data, to_char(v.hora_inicio, 'HH24"h"MI') AS hora,
            COALESCE(json_agg(json_build_object('id', p.usuario_id, 'nome', p.nome)) FILTER (WHERE p.usuario_id IS NOT NULL), '[]') AS selecionados
       FROM vagas_profissionais v
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       JOIN empresas e ON e.usuario_id = v.empresa_id
       JOIN cidades ci ON ci.id = v.cidade_id
       LEFT JOIN vaga_candidaturas vc ON vc.vaga_id = v.id AND vc.status = 'selecionado'
       LEFT JOIN profissionais p ON p.usuario_id = vc.profissional_id
      WHERE v.status <> 'cancelada'
        AND v.data_evento = (now() AT TIME ZONE 'America/Sao_Paulo')::date + 1
      GROUP BY v.id, cp.nome, e.nome_fantasia, ci.nome`
  );
  let n = 0;
  for (const v of vagas) {
    if (v.selecionados.length === 0) continue;
    for (const s of v.selecionados) {
      n += await enfileirar("lembrete_vaga", [
        {
          usuarioId: s.id,
          chave: `lembrete:${v.id}:${s.id}`,
          texto:
            `⏰ *Lembrete: seu evento é amanhã*\n\n` +
            `${nomeDaVaga(v)} · ${v.nome_fantasia}\n${v.data} às ${v.hora} · ${v.cidade_nome}\n\n` +
            `Se tiver qualquer imprevisto, avise a empresa o quanto antes.\n${urlSite()}/perfil-profissional?tab=vagas`,
        },
      ]);
    }
    // push: roda uma vez por dia (primeiraVezHoje no /api/whatsapp/processar)
    await enviarPush(
      v.selecionados.map((s) => s.id),
      {
        titulo: "⏰ Seu evento é amanhã",
        texto: `${nomeDaVaga(v)} · ${v.nome_fantasia} · ${v.data} às ${v.hora} · ${v.cidade_nome}`,
        url: "/perfil-profissional?tab=vagas",
        tag: `lembrete:${v.id}`,
      }
    );
    const nomes = v.selecionados.map((s) => s.nome).join(", ");
    n += await enfileirar("lembrete_vaga", [
      {
        usuarioId: v.empresa_id,
        chave: `lembrete:${v.id}:${v.empresa_id}`,
        texto:
          `⏰ *Lembrete: evento amanhã*\n\n` +
          `${nomeDaVaga(v)} · ${v.data} às ${v.hora} · ${v.cidade_nome}\n` +
          `Profissional(is) confirmado(s): ${nomes}\n\n${urlSite()}/painel/vagas/${v.id}`,
      },
    ]);
    await enviarPush([v.empresa_id], {
      titulo: "⏰ Evento amanhã",
      texto: `${nomeDaVaga(v)} · ${v.data} às ${v.hora} · Confirmado(s): ${nomes}`,
      url: `/painel/vagas/${v.id}`,
      tag: `lembrete:${v.id}`,
    });
  }
  return n;
}

// ---------------------------------------------------------------------
// REFORÇO DE VAGAS AINDA ABERTAS
// ---------------------------------------------------------------------

type VagaReforco = VagaInfo & {
  reforcos_enviados: number;
  candidatos: number;
  vagas_restantes: number;
  dias_para_evento: number;
  profissionais: string[];
};

const MAX_VAGAS_POR_MENSAGEM = 3;
const MAX_REFORCOS_SEMANA = 2;

/**
 * Uma vez por dia (chamado pelo /api/whatsapp/processar): vagas abertas que
 * ainda não fecharam ganham um reforço pros profissionais do perfil.
 *
 * Pra não virar spam:
 * - vaga: 1º reforço `reforcoDias` dias depois de publicada; 2º (último) só
 *   quando faltam até 4 dias pro evento e 3+ dias depois do 1º. Evento a
 *   menos de 2 dias não recebe (não dá tempo de combinar).
 * - profissional: só quem ativou o WhatsApp, combina com a vaga (função,
 *   estado, gênero), ainda não se candidatou e está livre na data/horário;
 *   no máximo 1 mensagem de reforço por dia e 2 por semana - várias vagas
 *   viram uma mensagem só (até 3, as mais próximas).
 * - empresa: no 1º reforço de uma vaga sem nenhum candidato, um aviso com
 *   quantos profissionais foram lembrados e uma dica.
 */
export async function enfileirarReforcosVagas(diasPrimeiro: number): Promise<{ vagas: number; mensagens: number }> {
  const vagas = await query<VagaReforco>(
    `SELECT v.id, v.empresa_id, v.titulo, cp.nome AS categoria_nome, e.nome_fantasia, ci.nome AS cidade_nome,
            to_char(v.data_evento, 'DD/MM') AS data, to_char(v.hora_inicio, 'HH24"h"MI') AS hora,
            v.reforcos_enviados,
            (SELECT count(*)::int FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id) AS candidatos,
            v.vagas_desejadas - (SELECT count(*)::int FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.status = 'selecionado') AS vagas_restantes,
            (v.data_evento - (now() AT TIME ZONE 'America/Sao_Paulo')::date)::int AS dias_para_evento,
            COALESCE((
              SELECT array_agg(p.usuario_id)
                FROM profissionais p
                JOIN usuarios u ON u.id = p.usuario_id AND u.whatsapp_avisos AND u.ativo AND NOT u.banido
                JOIN bairros pb ON pb.id = p.bairro_id
                JOIN cidades pci ON pci.id = pb.cidade_id
               WHERE pci.estado = ci.estado
                 AND (v.sexo_desejado = 'indiferente' OR v.sexo_desejado = p.sexo)
                 AND EXISTS (SELECT 1 FROM profissional_categorias pc
                              WHERE pc.profissional_id = p.usuario_id AND pc.categoria_id = v.categoria_profissional_id)
                 AND NOT EXISTS (SELECT 1 FROM vaga_candidaturas vc WHERE vc.vaga_id = v.id AND vc.profissional_id = p.usuario_id)
                 -- livre na data: sem dia inteiro bloqueado nem horário que bata com o da vaga
                 AND NOT EXISTS (
                   SELECT 1 FROM profissional_dias_indisponiveis b
                    WHERE b.profissional_id = p.usuario_id AND b.data = v.data_evento
                      AND (b.hora_inicio IS NULL
                           OR (b.hora_inicio < v.hora_inicio + make_interval(mins => round(v.duracao_horas * 60)::int)
                               AND b.hora_fim > v.hora_inicio))
                 )
            ), '{}') AS profissionais
       FROM vagas_profissionais v
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
       JOIN empresas e ON e.usuario_id = v.empresa_id
       JOIN cidades ci ON ci.id = v.cidade_id
      WHERE v.status = 'aberta'
        AND v.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date + 2
        AND (
          (v.reforcos_enviados = 0 AND v.criado_em <= now() - make_interval(days => $1::int))
          OR (v.reforcos_enviados = 1
              AND v.data_evento <= (now() AT TIME ZONE 'America/Sao_Paulo')::date + 4
              AND v.ultimo_reforco_em <= now() - interval '3 days')
        )
      ORDER BY v.data_evento`,
    [diasPrimeiro]
  );
  const elegiveis = vagas.filter((v) => v.vagas_restantes > 0);
  if (elegiveis.length === 0) return { vagas: 0, mensagens: 0 };

  // profissional -> vagas (já em ordem de data, as mais próximas primeiro)
  const porProfissional = new Map<string, VagaReforco[]>();
  for (const v of elegiveis) {
    for (const p of v.profissionais) {
      const lista = porProfissional.get(p) ?? [];
      lista.push(v);
      porProfissional.set(p, lista);
    }
  }

  // limite semanal (e diário, pela chave) de reforços por profissional
  const ids = [...porProfissional.keys()];
  const recentes = ids.length
    ? await query<{ usuario_id: string; n: number }>(
        `SELECT usuario_id, count(*)::int AS n FROM whatsapp_fila
          WHERE tipo = 'vaga_reforco' AND usuario_id = ANY($1::uuid[]) AND criado_em > now() - interval '7 days'
          GROUP BY usuario_id`,
        [ids]
      )
    : [];
  const naSemana = new Map(recentes.map((r) => [r.usuario_id, r.n]));
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const alcancePorVaga = new Map<string, number>();
  let mensagens = 0;

  for (const [profissionalId, lista] of porProfissional) {
    if ((naSemana.get(profissionalId) ?? 0) >= MAX_REFORCOS_SEMANA) continue;
    const escolhidas = lista.slice(0, MAX_VAGAS_POR_MENSAGEM);
    const linha = (v: VagaReforco) => `• ${nomeDaVaga(v)} · ${v.nome_fantasia}\n   ${v.data} às ${v.hora} · ${v.cidade_nome}`;
    const texto =
      escolhidas.length === 1
        ? `👀 *Essa vaga ainda está aberta e combina com você*\n\n${linha(escolhidas[0])}\n\nCandidate-se:\n${urlSite()}/vaga/${escolhidas[0].id}`
        : `👀 *Vagas ainda abertas que combinam com você*\n\n${escolhidas.map(linha).join("\n")}` +
          (lista.length > escolhidas.length ? `\n…e mais ${lista.length - escolhidas.length}` : "") +
          `\n\nVeja todas e candidate-se:\n${urlSite()}/perfil-profissional?tab=vagas`;
    const n = await enfileirar("vaga_reforco", [{ usuarioId: profissionalId, chave: `reforco:${profissionalId}:${hoje}`, texto }]);
    if (n > 0) {
      mensagens++;
      for (const v of escolhidas) alcancePorVaga.set(v.id, (alcancePorVaga.get(v.id) ?? 0) + 1);
    }
  }

  for (const v of elegiveis) {
    await query(`UPDATE vagas_profissionais SET reforcos_enviados = reforcos_enviados + 1, ultimo_reforco_em = now() WHERE id = $1`, [v.id]);
    const alcance = alcancePorVaga.get(v.id) ?? 0;
    if (v.reforcos_enviados === 0 && v.candidatos === 0 && alcance > 0) {
      await enfileirar("vaga_reforco_empresa", [
        {
          usuarioId: v.empresa_id,
          chave: `reforco_empresa:${v.id}`,
          texto:
            `📣 *Reforçamos a sua vaga*\n\n${nomeDaVaga(v)} (${v.data}) ainda não teve candidatos, então hoje lembramos ` +
            `${alcance} ${alcance === 1 ? "profissional" : "profissionais"} do perfil.\n\n` +
            `Dica: um valor informado e uma descrição com o que a pessoa vai fazer costumam atrair mais candidatos.\n${urlSite()}/painel/vagas/${v.id}`,
        },
      ]);
    }
  }
  return { vagas: elegiveis.length, mensagens };
}

// ---------------------------------------------------------------------
// REFORÇO DE PEDIDOS COM POUCAS RESPOSTAS
// ---------------------------------------------------------------------

/** Pedido que já tem essa quantidade de empresas interessadas não é reforçado. */
const META_INTERESSADAS = 3;

type PedidoReforco = {
  id: string;
  tipo_evento: string;
  data: string;
  cidade_nome: string;
  categorias: string | null;
  reforcos_enviados: number;
  empresas: string[];
};

/**
 * Uma vez por dia (chamado pelo /api/whatsapp/processar): pedido aberto com
 * menos de META_INTERESSADAS empresas interessadas ganha um reforço pras
 * empresas compatíveis que ainda não responderam.
 *
 * Mesmas travas do reforço de vagas:
 * - pedido: 1º reforço `diasPrimeiro` dias depois de publicado; 2º (último)
 *   4+ dias depois do 1º. Festa a menos de 3 dias não recebe.
 * - empresa: só quem ativou o WhatsApp, atende a categoria e o estado, não
 *   respondeu esse pedido e ainda tem cota do plano no mês (quem bateu o
 *   limite não conseguiria responder); no máximo 1 mensagem por dia e 2 por
 *   semana, com até 3 pedidos juntos.
 * O cliente não é avisado (não ativou WhatsApp com a gente).
 */
export async function enfileirarReforcosPedidos(diasPrimeiro: number): Promise<{ pedidos: number; mensagens: number }> {
  const pedidos = await query<PedidoReforco>(
    `SELECT p.id, p.tipo_evento, to_char(p.data_evento, 'DD/MM') AS data, ci.nome AS cidade_nome, p.reforcos_enviados,
            (SELECT string_agg(c.nome, ', ' ORDER BY c.nome) FROM pedido_categorias pc JOIN categorias c ON c.id = pc.categoria_id
              WHERE pc.pedido_id = p.id) AS categorias,
            COALESCE((
              SELECT array_agg(e.usuario_id)
                FROM empresas e
                JOIN usuarios u ON u.id = e.usuario_id AND u.whatsapp_avisos AND u.ativo AND NOT u.banido
               WHERE EXISTS (SELECT 1 FROM pedido_categorias pc
                               JOIN empresa_categorias ec ON ec.categoria_id = pc.categoria_id AND ec.empresa_id = e.usuario_id
                              WHERE pc.pedido_id = p.id)
                 AND EXISTS (SELECT 1 FROM empresa_areas_atuacao ea JOIN cidades cea ON cea.id = ea.cidade_id
                              WHERE ea.empresa_id = e.usuario_id AND cea.estado = ci.estado)
                 AND NOT EXISTS (SELECT 1 FROM pedido_interesses pi WHERE pi.pedido_id = p.id AND pi.empresa_id = e.usuario_id)
                 -- ainda tem cota do plano neste mês (mesma regra de manifestarInteresse)
                 AND COALESCE((
                       SELECT pl.limite_orcamentos_mes FROM assinaturas a JOIN planos pl ON pl.id = a.plano_id
                        WHERE a.usuario_id = e.usuario_id ORDER BY a.criado_em DESC LIMIT 1
                     ), 2147483647) > (
                       SELECT count(*) FROM pedido_interesses pi2
                        WHERE pi2.empresa_id = e.usuario_id AND date_trunc('month', pi2.criado_em) = date_trunc('month', now())
                     )
            ), '{}') AS empresas
       FROM pedidos p
       JOIN cidades ci ON ci.id = p.cidade_id
      WHERE p.status = 'aberto' AND p.oculto_admin = false
        AND p.data_evento >= (now() AT TIME ZONE 'America/Sao_Paulo')::date + 3
        AND (SELECT count(*) FROM pedido_interesses pi WHERE pi.pedido_id = p.id) < $2
        AND (
          (p.reforcos_enviados = 0 AND p.criado_em <= now() - make_interval(days => $1::int))
          OR (p.reforcos_enviados = 1 AND p.ultimo_reforco_em <= now() - interval '4 days')
        )
      ORDER BY p.data_evento`,
    [diasPrimeiro, META_INTERESSADAS]
  );
  if (pedidos.length === 0) return { pedidos: 0, mensagens: 0 };

  const porEmpresa = new Map<string, PedidoReforco[]>();
  for (const p of pedidos) {
    for (const e of p.empresas) {
      const lista = porEmpresa.get(e) ?? [];
      lista.push(p);
      porEmpresa.set(e, lista);
    }
  }

  const ids = [...porEmpresa.keys()];
  const recentes = ids.length
    ? await query<{ usuario_id: string; n: number }>(
        `SELECT usuario_id, count(*)::int AS n FROM whatsapp_fila
          WHERE tipo = 'pedido_reforco' AND usuario_id = ANY($1::uuid[]) AND criado_em > now() - interval '7 days'
          GROUP BY usuario_id`,
        [ids]
      )
    : [];
  const naSemana = new Map(recentes.map((r) => [r.usuario_id, r.n]));
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  let mensagens = 0;

  for (const [empresaId, lista] of porEmpresa) {
    if ((naSemana.get(empresaId) ?? 0) >= MAX_REFORCOS_SEMANA) continue;
    const escolhidos = lista.slice(0, MAX_VAGAS_POR_MENSAGEM);
    const linha = (p: PedidoReforco) =>
      `• ${p.tipo_evento} · ${p.data} · ${p.cidade_nome}${p.categorias ? `\n   Procura: ${p.categorias}` : ""}`;
    const texto =
      (escolhidos.length === 1
        ? `⏳ *Este cliente ainda está esperando propostas*\n\n${linha(escolhidos[0])}`
        : `⏳ *Clientes ainda esperando propostas*\n\n${escolhidos.map(linha).join("\n")}` +
          (lista.length > escolhidos.length ? `\n…e mais ${lista.length - escolhidos.length}` : "")) +
      `\n\nPoucas empresas responderam — é uma boa chance de fechar. Mostre interesse:\n${urlSite()}/painel/pedidos`;
    const n = await enfileirar("pedido_reforco", [{ usuarioId: empresaId, chave: `reforco_pedido:${empresaId}:${hoje}`, texto }]);
    if (n > 0) mensagens++;
  }

  await query(`UPDATE pedidos SET reforcos_enviados = reforcos_enviados + 1, ultimo_reforco_em = now() WHERE id = ANY($1::uuid[])`, [
    pedidos.map((p) => p.id),
  ]);
  return { pedidos: pedidos.length, mensagens };
}

/** Empresa convida um dos seus freelas favoritos para uma vaga → aviso ao profissional (WhatsApp + push). */
export function avisarConviteVaga(vagaId: string, profissionalId: string) {
  return seguro("convite_vaga", async () => {
    const v = await vagaInfo(vagaId);
    if (!v) return;
    const texto =
      `💌 *Convite para uma vaga*\n\n` +
      `${v.nome_fantasia} te convidou para ${nomeDaVaga(v)}.\n${v.data} às ${v.hora} · ${v.cidade_nome}\n\n` +
      `Veja a vaga e candidate-se:\n${urlSite()}/vaga/${v.id}`;
    await enfileirar("vaga_nova", [{ usuarioId: profissionalId, chave: `convite:${vagaId}:${profissionalId}`, texto }]);
    await enviarPush([profissionalId], {
      titulo: "💌 Você foi convidado(a) para uma vaga",
      texto: `${v.nome_fantasia} te convidou: ${nomeDaVaga(v)} · ${v.data} às ${v.hora} · ${v.cidade_nome}`,
      url: `/vaga/${v.id}`,
      tag: `convite:${v.id}`,
    });
  });
}
