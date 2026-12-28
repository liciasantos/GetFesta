"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { retirarPremioSelecaoVaga, concluirCicloVaga } from "@/lib/data/moedas";
import { conflitoAgenda } from "@/lib/data/disponibilidade";
import { avaliarProfissionalSchema, criarVagaSchema, enderecoVagaSchema } from "@/lib/validators";
import { duracaoEntre } from "@/lib/vaga-horario";
import { motivosValidos } from "@/lib/avaliacao-motivos";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import { sendEmail, buildVagaSelecionadaEmail, buildCandidatoDesistiuEmail } from "@/lib/email";
import { avisarCandidatura, avisarDesistencia, avisarEnderecoVaga, avisarSelecionado, avisarVagaNova } from "@/lib/whatsapp/avisos";

export type VagaActionState = { error?: string; success?: boolean } | undefined;

/** Profissional abriu a aba Vagas: as vagas publicadas até agora deixam de
 * contar como novas (selo do menu e etiqueta "Nova"). Sem revalidatePath de
 * propósito - as etiquetas da visita atual continuam até a próxima. */
export async function marcarVagasVistas(): Promise<void> {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") return;
  await query(`UPDATE profissionais SET vagas_vistas_em = now() WHERE usuario_id = $1`, [session.usuarioId]);
}

export async function criarVaga(_prevState: VagaActionState, formData: FormData): Promise<VagaActionState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const parsed = criarVagaSchema.safeParse({
    categoriaProfissionalId: formData.get("categoriaProfissionalId"),
    cidadeId: formData.get("cidadeId"),
    bairroId: formData.get("bairroId") || undefined,
    dataEvento: formData.get("dataEvento"),
    horaInicio: formData.get("horaInicio"),
    horaTermino: formData.get("horaTermino") || undefined,
    duracaoHoras: formData.get("duracaoHoras") || undefined,
    valor: formData.get("valor") || undefined,
    descricao: formData.get("descricao"),
    titulo: formData.get("titulo") || undefined,
    sexoDesejado: formData.get("sexoDesejado") || undefined,
    vagasDesejadas: formData.get("vagasDesejadas") || undefined,
    endereco: formData.get("endereco") ?? undefined,
    enderecoInstrucoes: formData.get("enderecoInstrucoes") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  const duracaoHoras = parsed.data.horaTermino ? duracaoEntre(parsed.data.horaInicio, parsed.data.horaTermino) : (parsed.data.duracaoHoras ?? null);
  if (duracaoHoras === null) return { error: "O horário de término precisa ser diferente do horário de início." };
  if (duracaoHoras < 0.5) return { error: "O evento precisa durar pelo menos 30 minutos." };

  // "Repetir em outras datas": cada data vira uma vaga separada (até 8 extras), com os mesmos dados
  const extras = [...new Set(formData.getAll("datasExtras").map((d) => String(d)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))]
    .filter((d) => d !== parsed.data.dataEvento)
    .slice(0, 8);
  if (extras.length > 0 && !(await empresaTemPlanoPago(session.usuarioId)))
    return { error: "Repetir a vaga em várias datas está nos planos Light e Completo. Publique uma data por vez ou conheça os planos no seu painel." };
  const datas = [parsed.data.dataEvento, ...extras];
  const criadas: string[] = [];
  for (const dataEvento of datas) {
    const nova = await queryOne<{ id: string }>(
      `INSERT INTO vagas_profissionais (
         empresa_id, categoria_profissional_id, cidade_id, bairro_id, data_evento, hora_inicio, duracao_horas, valor, descricao, sexo_desejado, vagas_desejadas, titulo,
         endereco, endereco_instrucoes
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [
        session.usuarioId,
        parsed.data.categoriaProfissionalId,
        parsed.data.cidadeId,
        parsed.data.bairroId ?? null,
        dataEvento,
        parsed.data.horaInicio,
        duracaoHoras,
        parsed.data.valor ?? null,
        parsed.data.descricao,
        parsed.data.sexoDesejado ?? "indiferente",
        parsed.data.vagasDesejadas ?? 1,
        parsed.data.titulo || null,
        parsed.data.endereco || null,
        parsed.data.enderecoInstrucoes || null,
      ]
    );
    if (nova) criadas.push(nova.id);
  }

  for (const vagaId of criadas) after(() => avisarVagaNova(vagaId));
  revalidatePath("/painel/vagas");
  redirect(`/painel/vagas?publicada=1${criadas.length > 1 ? `&qtd=${criadas.length}` : ""}`);
}

/** Empresa edita uma vaga já publicada - só permitido enquanto estiver
 * 'aberta' (depois de preenchida/cancelada os candidatos já foram avisados
 * e a agenda bloqueada, então mudar os dados não faria sentido). Não deixa
 * reduzir vagas_desejadas abaixo de quem já foi selecionado; se o novo valor
 * bater exatamente com quem já está selecionado, fecha a vaga sozinha (mesma
 * regra de quando a última posição é preenchida via selecionarCandidatoVaga). */
export async function editarVaga(_prevState: VagaActionState, formData: FormData): Promise<VagaActionState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const vagaId = formData.get("id");
  if (typeof vagaId !== "string" || !vagaId) return { error: "Vaga não encontrada." };

  const parsed = criarVagaSchema.safeParse({
    categoriaProfissionalId: formData.get("categoriaProfissionalId"),
    cidadeId: formData.get("cidadeId"),
    bairroId: formData.get("bairroId") || undefined,
    dataEvento: formData.get("dataEvento"),
    horaInicio: formData.get("horaInicio"),
    horaTermino: formData.get("horaTermino") || undefined,
    duracaoHoras: formData.get("duracaoHoras") || undefined,
    valor: formData.get("valor") || undefined,
    descricao: formData.get("descricao"),
    titulo: formData.get("titulo") || undefined,
    sexoDesejado: formData.get("sexoDesejado") || undefined,
    vagasDesejadas: formData.get("vagasDesejadas") || undefined,
    endereco: formData.get("endereco") ?? undefined,
    enderecoInstrucoes: formData.get("enderecoInstrucoes") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  const duracaoHoras = parsed.data.horaTermino ? duracaoEntre(parsed.data.horaInicio, parsed.data.horaTermino) : (parsed.data.duracaoHoras ?? null);
  if (duracaoHoras === null) return { error: "O horário de término precisa ser diferente do horário de início." };
  if (duracaoHoras < 0.5) return { error: "O evento precisa durar pelo menos 30 minutos." };

  const vaga = await queryOne<{ status: string }>(
    `SELECT status FROM vagas_profissionais WHERE id = $1 AND empresa_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!vaga) return { error: "Vaga não encontrada." };
  if (vaga.status !== "aberta") return { error: "Só é possível editar vagas em aberto." };

  const vagasDesejadas = parsed.data.vagasDesejadas ?? 1;
  const selecionados = await queryOne<{ total: string }>(
    `SELECT count(*) AS total FROM vaga_candidaturas WHERE vaga_id = $1 AND status = 'selecionado'`,
    [vagaId]
  );
  const totalSelecionados = Number(selecionados?.total ?? 0);
  if (vagasDesejadas < totalSelecionados) {
    return { error: `Já tem ${totalSelecionados} selecionado(s) - não dá pra pedir menos que isso.` };
  }

  await query(
    `UPDATE vagas_profissionais
     SET categoria_profissional_id = $1, cidade_id = $2, bairro_id = $3, data_evento = $4, hora_inicio = $5,
         duracao_horas = $6, valor = $7, descricao = $8, sexo_desejado = $9, vagas_desejadas = $10, titulo = $13,
         endereco = $14, endereco_instrucoes = $15
     WHERE id = $11 AND empresa_id = $12`,
    [
      parsed.data.categoriaProfissionalId,
      parsed.data.cidadeId,
      parsed.data.bairroId ?? null,
      parsed.data.dataEvento,
      parsed.data.horaInicio,
      duracaoHoras,
      parsed.data.valor ?? null,
      parsed.data.descricao,
      parsed.data.sexoDesejado ?? "indiferente",
      vagasDesejadas,
      vagaId,
      session.usuarioId,
      parsed.data.titulo || null,
      parsed.data.endereco || null,
      parsed.data.enderecoInstrucoes || null,
    ]
  );

  if (totalSelecionados > 0 && totalSelecionados >= vagasDesejadas) {
    await query(`UPDATE vagas_profissionais SET status = 'preenchida' WHERE id = $1`, [vagaId]);
    await query(`UPDATE vaga_candidaturas SET status = 'recusado' WHERE vaga_id = $1 AND status = 'candidatado'`, [
      vagaId,
    ]);
  }

  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  revalidatePath("/perfil-profissional");
  redirect(`/painel/vagas/${vagaId}`);
}

export type CandidatarVagaResult = { error?: string; ok?: boolean };

/**
 * Profissional se candidata a uma vaga - o botão nunca recebe/expõe dados da
 * empresa (nem telefone, nem instagram): só registra o interesse. A empresa é
 * quem vê a lista de candidatos e decide contatar (secao 6 do schema: o
 * profissional é visível pra empresa autenticada, não o contrário).
 */
export async function candidatarVaga(vagaId: string): Promise<CandidatarVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") {
    return { error: "Só profissionais logados podem se candidatar." };
  }

  const vaga = await queryOne<{ status: string; data: string; hora: string; duracao_horas: string }>(
    `SELECT status, data_evento::text AS data, to_char(hora_inicio, 'HH24:MI') AS hora, duracao_horas
       FROM vagas_profissionais WHERE id = $1`,
    [vagaId]
  );
  if (!vaga || vaga.status !== "aberta") {
    return { error: "Essa vaga não está mais disponível." };
  }

  // um evento por vez: não deixa se candidatar a uma vaga em horário já ocupado
  const jaCandidato = await queryOne(`SELECT 1 FROM vaga_candidaturas WHERE vaga_id = $1 AND profissional_id = $2`, [
    vagaId,
    session.usuarioId,
  ]);
  if (!jaCandidato) {
    const conflito = await conflitoAgenda(
      session.usuarioId,
      vaga.data,
      vaga.hora,
      calcularHoraFim(vaga.hora, Number(vaga.duracao_horas)),
      { ignorarVagaId: vagaId }
    );
    if (conflito?.tipo === "vaga") {
      return { error: `Você já tem um evento nesse dia e horário: ${conflito.descricao}, ${conflito.quando}.` };
    }
    if (conflito) {
      return {
        error: `Você marcou esse horário como indisponível no seu calendário (${conflito.quando}). Libere o horário na aba Calendário para se candidatar.`,
      };
    }
  }

  const inserida = await query(
    `INSERT INTO vaga_candidaturas (vaga_id, profissional_id) VALUES ($1, $2) ON CONFLICT (vaga_id, profissional_id) DO NOTHING RETURNING id`,
    [vagaId, session.usuarioId]
  );
  if (inserida.length > 0) {
    const profissionalId = session.usuarioId;
    after(() => avisarCandidatura(vagaId, profissionalId));
  }

  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Profissional retira a própria candidatura.
 * - Ainda "candidatado": a candidatura é apagada (dá pra se candidatar de
 *   novo enquanto a vaga estiver aberta).
 * - Já "selecionado": é uma desistência - libera o bloqueio de agenda, reabre
 *   a vaga se ela tinha fechado por estar completa (devolvendo quem foi
 *   recusado pra 'candidatado', mesma regra de desfazerSelecaoCandidato) e
 *   avisa a empresa por e-mail.
 * Depois da data do evento não dá mais pra retirar. */
export async function retirarCandidatura(vagaId: string): Promise<CandidatarVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") return { error: "Sessão inválida." };

  const c = await queryOne<{
    status: string;
    vaga_status: string;
    evento_passou: boolean;
    empresa_id: string;
    data_evento: string;
    categoria_nome: string;
  }>(
    `SELECT vc.status, v.status AS vaga_status, v.empresa_id, v.data_evento, COALESCE(v.titulo, cp.nome) AS categoria_nome,
            (v.data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS evento_passou
       FROM vaga_candidaturas vc
       JOIN vagas_profissionais v ON v.id = vc.vaga_id
       JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
      WHERE vc.vaga_id = $1 AND vc.profissional_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!c) return { error: "Candidatura não encontrada." };
  if (c.status === "recusado") return { error: "Essa candidatura já foi encerrada pela empresa." };
  if (c.evento_passou) return { error: "O evento já aconteceu - não dá mais pra retirar a candidatura." };

  await query(`DELETE FROM vaga_candidaturas WHERE vaga_id = $1 AND profissional_id = $2`, [vagaId, session.usuarioId]);

  if (c.status === "selecionado") {
    await query(`DELETE FROM profissional_dias_indisponiveis WHERE vaga_id = $1 AND profissional_id = $2`, [
      vagaId,
      session.usuarioId,
    ]);
    await retirarPremioSelecaoVaga(session.usuarioId, vagaId);
    if (c.vaga_status === "preenchida") {
      await query(`UPDATE vagas_profissionais SET status = 'aberta' WHERE id = $1`, [vagaId]);
      await query(`UPDATE vaga_candidaturas SET status = 'candidatado' WHERE vaga_id = $1 AND status = 'recusado'`, [
        vagaId,
      ]);
    }
    const dados = await queryOne<{ email: string | null; nome_fantasia: string; profissional_nome: string }>(
      `SELECT u.email, e.nome_fantasia, p.nome AS profissional_nome
         FROM empresas e JOIN usuarios u ON u.id = e.usuario_id
         JOIN profissionais p ON p.usuario_id = $2
        WHERE e.usuario_id = $1`,
      [c.empresa_id, session.usuarioId]
    );
    if (dados?.email) {
      const { subject, html } = buildCandidatoDesistiuEmail(
        dados.nome_fantasia,
        dados.profissional_nome,
        c.categoria_nome,
        c.data_evento,
        vagaId
      );
      await sendEmail({ to: dados.email, subject, html });
    }
    if (dados) {
      const nome = dados.profissional_nome;
      after(() => avisarDesistencia(vagaId, nome));
    }
  }

  revalidatePath("/perfil-profissional");
  revalidatePath(`/vaga/${vagaId}`);
  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  return { ok: true };
}

export type FecharVagaResult = { error?: string; ok?: boolean };

/** Calcula o horário de término (HH:MM) a partir do início + duração em
 * horas. Retorna null se passar da meia-noite (TIME não representa isso) -
 * nesse caso o chamador bloqueia o dia inteiro em vez de um horário. */
function calcularHoraFim(horaInicio: string, duracaoHoras: number): string | null {
  const [h, m] = horaInicio.split(":").map(Number);
  const totalMin = h * 60 + m + Math.round(duracaoHoras * 60);
  if (totalMin >= 24 * 60) return null;
  const fh = Math.floor(totalMin / 60);
  const fm = totalMin % 60;
  return `${String(fh).padStart(2, "0")}:${String(fm).padStart(2, "0")}`;
}

/** Empresa seleciona um candidato pra uma das vagas_desejadas dessa vaga -
 * bloqueia automaticamente o dia/horário do evento na agenda do profissional
 * (profissional_dias_indisponiveis, com vaga_id pra poder desfazer depois -
 * ver desfazerSelecaoCandidato) e avisa o profissional por e-mail. Quando o
 * número de selecionados atinge vagas_desejadas, a vaga fecha sozinha
 * ('preenchida') e quem ainda estava só 'candidatado' vira 'recusado'. */
export async function selecionarCandidatoVaga(vagaId: string, profissionalId: string): Promise<FecharVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const candidatura = await queryOne<{ id: string; status: string }>(
    `SELECT id, status FROM vaga_candidaturas WHERE vaga_id = $1 AND profissional_id = $2`,
    [vagaId, profissionalId]
  );
  if (!candidatura) return { error: "Esse profissional não é candidato dessa vaga." };
  if (candidatura.status === "selecionado") return { error: "Esse profissional já foi selecionado." };

  const vaga = await queryOne<{
    categoria_nome: string;
    data_evento: string;
    hora_inicio: string;
    duracao_horas: string;
    nome_fantasia: string;
    status: string;
    vagas_desejadas: number;
  }>(
    `SELECT COALESCE(v.titulo, cp.nome) AS categoria_nome, v.data_evento, v.hora_inicio, v.duracao_horas, e.nome_fantasia,
            v.status, v.vagas_desejadas
     FROM vagas_profissionais v
     JOIN categorias_profissionais cp ON cp.id = v.categoria_profissional_id
     JOIN empresas e ON e.usuario_id = v.empresa_id
     WHERE v.id = $1 AND v.empresa_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!vaga) return { error: "Vaga não encontrada." };
  if (vaga.status !== "aberta") return { error: "Essa vaga não está mais aberta." };

  const jaSelecionados = await queryOne<{ total: string }>(
    `SELECT count(*) AS total FROM vaga_candidaturas WHERE vaga_id = $1 AND status = 'selecionado'`,
    [vagaId]
  );
  const totalSelecionados = Number(jaSelecionados?.total ?? 0);
  if (totalSelecionados >= vaga.vagas_desejadas) {
    return { error: "Todas as vagas dessa publicação já foram preenchidas." };
  }

  // um evento por vez: o profissional já foi escolhido para outro evento nesse horário?
  const quando = await queryOne<{ data: string; hora: string }>(
    `SELECT data_evento::text AS data, to_char(hora_inicio, 'HH24:MI') AS hora FROM vagas_profissionais WHERE id = $1`,
    [vagaId]
  );
  if (quando) {
    const conflito = await conflitoAgenda(
      profissionalId,
      quando.data,
      quando.hora,
      calcularHoraFim(quando.hora, Number(vaga.duracao_horas)),
      { ignorarVagaId: vagaId, soVagas: true }
    );
    if (conflito) {
      return {
        error: `Esse profissional já foi escolhido para outro evento nesse dia e horário (${conflito.quando}). Escolha outro candidato.`,
      };
    }
  }

  await query(`UPDATE vaga_candidaturas SET status = 'selecionado' WHERE vaga_id = $1 AND profissional_id = $2`, [
    vagaId,
    profissionalId,
  ]);

  // essa foi a ultima vaga que faltava preencher - fecha a publicacao e
  // recusa quem ainda estava so candidatado.
  if (totalSelecionados + 1 >= vaga.vagas_desejadas) {
    await query(`UPDATE vagas_profissionais SET status = 'preenchida' WHERE id = $1`, [vagaId]);
    await query(`UPDATE vaga_candidaturas SET status = 'recusado' WHERE vaga_id = $1 AND status = 'candidatado'`, [
      vagaId,
    ]);
  }

  try {
    const horaFim = calcularHoraFim(vaga.hora_inicio, Number(vaga.duracao_horas));
    if (horaFim) {
      await query(
        `INSERT INTO profissional_dias_indisponiveis (profissional_id, data, hora_inicio, hora_fim, vaga_id)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
        [profissionalId, vaga.data_evento, vaga.hora_inicio, horaFim, vagaId]
      );
    } else {
      // evento passa da meia-noite - bloqueia o dia inteiro pra nao arriscar sobreposicao
      await query(
        `INSERT INTO profissional_dias_indisponiveis (profissional_id, data, vaga_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [profissionalId, vaga.data_evento, vagaId]
      );
    }
  } catch {
    // se ja existir um bloqueio manual conflitante nesse horario, nao trava a selecao por causa disso
  }

  const profissional = await queryOne<{ email: string | null; nome: string }>(
    `SELECT u.email, p.nome FROM profissionais p JOIN usuarios u ON u.id = p.usuario_id WHERE p.usuario_id = $1`,
    [profissionalId]
  );
  if (profissional?.email) {
    const { subject, html } = buildVagaSelecionadaEmail(
      profissional.nome,
      vaga.categoria_nome,
      vaga.nome_fantasia,
      vaga.data_evento,
      vaga.hora_inicio
    );
    await sendEmail({ to: profissional.email, subject, html });
  }
  after(() => avisarSelecionado(vagaId, profissionalId));

  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Desfaz a seleção de UM candidato (ex.: ele ficou impossibilitado de
 * cumprir o evento) - libera o bloqueio de agenda dele e, se a vaga já
 * estava com todas as posições preenchidas, reabre pra novos candidatos e
 * devolve quem tinha sido recusado pra 'candidatado' (já que uma posição
 * abriu de novo). Diferente da versão antiga, não mexe nos outros
 * profissionais que continuam selecionados. */
export async function desfazerSelecaoCandidato(vagaId: string, profissionalId: string): Promise<FecharVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const vaga = await queryOne<{ id: string; status: string }>(
    `SELECT id, status FROM vagas_profissionais WHERE id = $1 AND empresa_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!vaga) return { error: "Vaga não encontrada." };

  const res = await query<{ id: string }>(
    `UPDATE vaga_candidaturas SET status = 'candidatado' WHERE vaga_id = $1 AND profissional_id = $2 AND status = 'selecionado' RETURNING id`,
    [vagaId, profissionalId]
  );
  if (res.length === 0) return { error: "Esse profissional não está selecionado nessa vaga." };

  await query(`DELETE FROM profissional_dias_indisponiveis WHERE vaga_id = $1 AND profissional_id = $2`, [
    vagaId,
    profissionalId,
  ]);
  await retirarPremioSelecaoVaga(profissionalId, vagaId);

  if (vaga.status === "preenchida") {
    await query(`UPDATE vagas_profissionais SET status = 'aberta' WHERE id = $1`, [vagaId]);
    await query(`UPDATE vaga_candidaturas SET status = 'candidatado' WHERE vaga_id = $1 AND status = 'recusado'`, [
      vagaId,
    ]);
  }

  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Empresa decide fechar a vaga mesmo sem preencher todas as posições
 * desejadas (ex.: precisava de 3, só conseguiu 2 e já está bom) - recusa
 * quem ainda estava só candidatado. */
export async function finalizarVagaAntecipadamente(vagaId: string): Promise<FecharVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const selecionados = await queryOne<{ total: string }>(
    `SELECT count(*) AS total
     FROM vaga_candidaturas vc
     JOIN vagas_profissionais v ON v.id = vc.vaga_id AND v.id = $1 AND v.empresa_id = $2
     WHERE vc.status = 'selecionado'`,
    [vagaId, session.usuarioId]
  );
  if (Number(selecionados?.total ?? 0) === 0) {
    return { error: "Selecione pelo menos um candidato antes de finalizar." };
  }

  const res = await query<{ id: string }>(
    `UPDATE vagas_profissionais SET status = 'preenchida' WHERE id = $1 AND empresa_id = $2 AND status = 'aberta' RETURNING id`,
    [vagaId, session.usuarioId]
  );
  if (res.length === 0) return { error: "Vaga não encontrada." };

  await query(`UPDATE vaga_candidaturas SET status = 'recusado' WHERE vaga_id = $1 AND status = 'candidatado'`, [
    vagaId,
  ]);

  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  revalidatePath("/perfil-profissional");
  return { ok: true };
}

/** Empresa informa que não fechou com ninguém (vaga cancelada ou evento
 * aconteceu sem contratar via GetFesta) - fecha o loop de acompanhamento. */
export async function marcarVagaNaoPreenchida(vagaId: string): Promise<FecharVagaResult> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const res = await query<{ id: string }>(
    `UPDATE vagas_profissionais SET status = 'cancelada' WHERE id = $1 AND empresa_id = $2 RETURNING id`,
    [vagaId, session.usuarioId]
  );
  if (res.length === 0) return { error: "Vaga não encontrada." };

  revalidatePath("/painel/vagas");
  revalidatePath(`/painel/vagas/${vagaId}`);
  return { ok: true };
}

export type AvaliarProfissionalState = { error?: string; success?: boolean } | undefined;

/** Empresa avalia o profissional depois de fechar a vaga com ele - alimenta a
 * pontuação usada em "buscar profissionais" (ver lib/data/profissionais.ts:
 * listProfissionaisCompativeis). Só pode avaliar quem de fato foi selecionado
 * pra essa vaga, e só uma vez por vaga (reenviar atualiza a nota/comentário). */
export async function avaliarProfissional(
  _prevState: AvaliarProfissionalState,
  formData: FormData
): Promise<AvaliarProfissionalState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };

  const parsed = avaliarProfissionalSchema.safeParse({
    vagaId: formData.get("vagaId"),
    profissionalId: formData.get("profissionalId"),
    nota: formData.get("nota"),
    comentario: formData.get("comentario") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const vaga = await queryOne<{ id: string }>(
    `SELECT v.id FROM vagas_profissionais v
     JOIN vaga_candidaturas vc ON vc.vaga_id = v.id AND vc.profissional_id = $3 AND vc.status = 'selecionado'
     WHERE v.id = $1 AND v.empresa_id = $2`,
    [parsed.data.vagaId, session.usuarioId, parsed.data.profissionalId]
  );
  if (!vaga) return { error: "Essa vaga não pode ser avaliada." };

  const motivos = motivosValidos(
    parsed.data.nota,
    formData.getAll("motivos").map((m) => String(m))
  );
  await query(
    `INSERT INTO avaliacoes_profissional (profissional_id, empresa_id, vaga_id, nota, comentario, motivos)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (vaga_id, empresa_id, profissional_id) DO UPDATE SET nota = $4, comentario = $5, motivos = $6`,
    [parsed.data.profissionalId, session.usuarioId, parsed.data.vagaId, parsed.data.nota, parsed.data.comentario?.trim() || null, motivos]
  );

  await concluirCicloVaga(parsed.data.vagaId, parsed.data.profissionalId);

  revalidatePath(`/painel/vagas/${parsed.data.vagaId}`);
  return { success: true };
}

export type EnderecoVagaState = { error?: string; ok?: boolean } | undefined;

/** Empresa informa/corrige o endereço completo do evento - a qualquer momento
 * antes do evento (inclusive depois de fechar com o profissional). Se já tem
 * gente selecionada e o endereço mudou, avisa (WhatsApp/push). */
export async function salvarEnderecoVaga(
  vagaId: string,
  _prev: EnderecoVagaState,
  formData: FormData
): Promise<EnderecoVagaState> {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return { error: "Sessão inválida." };
  const parsed = enderecoVagaSchema.safeParse({
    endereco: formData.get("endereco") ?? "",
    enderecoInstrucoes: formData.get("enderecoInstrucoes") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  const atual = await queryOne<{ endereco: string | null; endereco_instrucoes: string | null; status: string; passou: boolean }>(
    `SELECT endereco, endereco_instrucoes, status::text AS status,
            data_evento < (now() AT TIME ZONE 'America/Sao_Paulo')::date AS passou
       FROM vagas_profissionais WHERE id = $1 AND empresa_id = $2`,
    [vagaId, session.usuarioId]
  );
  if (!atual) return { error: "Vaga não encontrada." };
  if (atual.status === "cancelada") return { error: "Esta vaga foi encerrada." };
  if (atual.passou) return { error: "O evento já aconteceu." };

  const endereco = parsed.data.endereco || null;
  const instrucoes = parsed.data.enderecoInstrucoes || null;
  if (endereco === atual.endereco && instrucoes === atual.endereco_instrucoes) return { ok: true };

  await query(`UPDATE vagas_profissionais SET endereco = $1, endereco_instrucoes = $2 WHERE id = $3 AND empresa_id = $4`, [
    endereco,
    instrucoes,
    vagaId,
    session.usuarioId,
  ]);
  if (endereco) after(() => avisarEnderecoVaga(vagaId));
  revalidatePath(`/painel/vagas/${vagaId}`);
  revalidatePath("/perfil-profissional");
  return { ok: true };
}
