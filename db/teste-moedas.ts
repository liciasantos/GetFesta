/**
 * Teste das regras das moedas contra o banco local (cria e apaga usuarios de teste).
 *   npx tsx db/teste-moedas.ts
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { pool, query, queryOne } from "../lib/db";
import { listRankingMoedas, precisaConfirmarEmail, sincronizarIndicacoes } from "../lib/data/moedas";
import {
  LIMITES,
  elegivelMes,
  elegivelTrimestre,
  nivelPorMoedas,
  normalizarLinkInstagram,
  tituloDaPosicao,
  periodoMes,
  periodoTrimestre,
} from "../lib/moedas";

const PREFIXO = "teste-moedas-";
let ok = 0;
const t = (nome: string, cond: unknown) => {
  assert.ok(cond, nome);
  ok++;
  console.log("  ok -", nome);
};

async function novoUsuario(nome: string, tipo: "profissional" | "cliente", opts: { verificado?: boolean; ip?: string; indicadoPor?: string } = {}) {
  const u = await queryOne<{ id: string }>(
    `INSERT INTO usuarios (tipo, email, email_verificado, cadastro_ip_hash, indicado_por)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [tipo, `${PREFIXO}${nome}@teste.local`, opts.verificado ?? true, opts.ip ?? null, opts.indicadoPor ?? null]
  );
  return u!.id;
}

async function limpar() {
  await query(`DELETE FROM usuarios WHERE email LIKE $1`, [`${PREFIXO}%`]);
}

async function main() {
  await limpar();

  console.log("Regras puras");
  t("periodo do mês cobre o mês", periodoMes(new Date("2026-12-09T15:00:00Z")).inicio === "2026-12-01" && periodoMes(new Date("2026-12-09T15:00:00Z")).fim === "2027-01-01");
  t("dias restantes em 9/12 = 23", periodoMes(new Date("2026-12-09T15:00:00Z")).diasRestantes === 23);
  t("virada de mês no fuso de Brasília (1/1 01:00 UTC ainda é 31/12)", periodoMes(new Date("2027-01-01T01:00:00Z")).inicio === "2026-12-01");
  t("trimestre de dezembro é o 4º", periodoTrimestre(new Date("2026-12-09T15:00:00Z")).inicio === "2026-10-01");
  t("link de reel normaliza", normalizarLinkInstagram("https://instagram.com/reels/AbC123xyz/?igsh=1") === "https://www.instagram.com/reel/AbC123xyz/");
  t("link que não é do instagram é recusado", normalizarLinkInstagram("https://evil.com/p/AbC123xyz/") === null);
  t("perfil do instagram (sem /p/) é recusado", normalizarLinkInstagram("https://instagram.com/getfesta") === null);
  t("elegível no mês só com o mínimo", elegivelMes(LIMITES.minimoMes) && !elegivelMes(LIMITES.minimoMes - 1));
  t("trimestre exige constância", !elegivelTrimestre(500, 1) && elegivelTrimestre(LIMITES.minimoTrimestre, 2));

  console.log("Níveis da guilda");
  t("0 moedas é nível 1", nivelPorMoedas(0).atual.numero === 1);
  t("30 moedas sobe pro nível 2", nivelPorMoedas(30).atual.numero === 2 && nivelPorMoedas(29).atual.numero === 1);
  t("progresso no meio do nível 2 (65 de 30→100 = 50%)", nivelPorMoedas(65).pct === 50 && nivelPorMoedas(65).faltam === 35);
  t("nível máximo não tem próximo", nivelPorMoedas(5000).proximo === null && nivelPorMoedas(5000).atual.numero === 6);
  t("número negativo não quebra", nivelPorMoedas(-20).atual.numero === 1);
  t("títulos do topo", tituloDaPosicao(1) === "Campeão da temporada" && tituloDaPosicao(6) === null);

  console.log("E-mail: contas antigas liberadas, novas precisam confirmar");
  const antiga = await novoUsuario("antiga", "profissional", { verificado: false });
  await query(`UPDATE usuarios SET criado_em = '2026-11-01' WHERE id = $1`, [antiga]);
  const nova = await novoUsuario("nova", "profissional", { verificado: false });
  await query(`UPDATE usuarios SET criado_em = '2026-12-11' WHERE id = $1`, [nova]);
  const novaOk = await novoUsuario("nova-confirmada", "profissional", { verificado: true });
  await query(`UPDATE usuarios SET criado_em = '2026-12-11' WHERE id = $1`, [novaOk]);
  t("conta antiga sem confirmação não precisa confirmar", !(await precisaConfirmarEmail(antiga)));
  t("conta nova sem confirmação precisa confirmar", await precisaConfirmarEmail(nova));
  t("conta nova já confirmada não precisa", !(await precisaConfirmarEmail(novaOk)));

  console.log("Indicações");
  const R = await novoUsuario("indicador", "profissional", { ip: "hash-R" });
  const I1 = await novoUsuario("i1", "cliente", { ip: "hash-1", indicadoPor: R });
  const I2 = await novoUsuario("i2-mesma-rede-do-indicador", "cliente", { ip: "hash-R", indicadoPor: R });
  const I3 = await novoUsuario("i3", "cliente", { ip: "hash-Z", indicadoPor: R });
  const I4 = await novoUsuario("i4-mesma-rede-do-i3", "cliente", { ip: "hash-Z", indicadoPor: R });
  const I5 = await novoUsuario("i5-sem-email", "cliente", { ip: "hash-5", indicadoPor: R, verificado: false });
  await sincronizarIndicacoes(true);
  await sincronizarIndicacoes(true); // idempotente

  const cont = async (ref: string) =>
    Number((await queryOne<{ n: string }>(`SELECT count(*) AS n FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'indicacao_cadastro' AND ref_usuario = $2`, [R, ref]))!.n);
  t("indicado válido rende cadastro uma vez só (rodou 2x)", (await cont(I1)) === 1);
  t("mesma rede do indicador não conta", (await cont(I2)) === 0);
  t("1º indicado de uma rede conta", (await cont(I3)) === 1);
  t("2º indicado da mesma rede não conta", (await cont(I4)) === 0);
  t("e-mail não confirmado não conta", (await cont(I5)) === 0);

  const antes = await listRankingMoedas(periodoMes(), { limite: 500 });
  t("moeda em carência não aparece no ranking", !antes.some((r) => r.usuarioId === R));
  await query(`UPDATE moedas_lancamentos SET liberar_em = now() WHERE usuario_id = $1`, [R]);
  const depois = await listRankingMoedas(periodoMes(), { limite: 500 });
  const meu = depois.find((r) => r.usuarioId === R);
  t("depois da carência entra no ranking com 20 (2 indicados válidos)", meu?.total === 20);
  t("pessoa aparece só pelo primeiro nome / participante", !!meu && !meu.nome.includes("@"));

  console.log("Teto mensal de indicados");
  const R2 = await novoUsuario("indicador2", "profissional", { ip: "hash-R2" });
  for (let i = 0; i < LIMITES.indicadosPorMes + 3; i++) await novoUsuario(`teto-${i}`, "cliente", { ip: `hash-teto-${i}`, indicadoPor: R2 });
  await sincronizarIndicacoes(true);
  const n2 = Number((await queryOne<{ n: string }>(`SELECT count(*) AS n FROM moedas_lancamentos WHERE usuario_id = $1 AND tipo = 'indicacao_cadastro'`, [R2]))!.n);
  t(`só ${LIMITES.indicadosPorMes} indicados rendem moeda no mês`, n2 === LIMITES.indicadosPorMes);

  console.log("Posts e bloqueio");
  const link = "https://www.instagram.com/p/TESTE12345/";
  await query(`INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, status, ref_texto) VALUES ($1,'post_instagram',15,'pendente',$2)`, [R, link]);
  let duplicou = false;
  try {
    await query(`INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, status, ref_texto) VALUES ($1,'post_instagram',15,'pendente',$2)`, [R2, link]);
  } catch {
    duplicou = true;
  }
  t("o mesmo post não pode ser enviado por outra conta", duplicou);
  const pendenteNoRanking = (await listRankingMoedas(periodoMes(), { limite: 500 })).find((r) => r.usuarioId === R);
  t("post pendente não conta no ranking", pendenteNoRanking?.total === 20);
  await query(`UPDATE moedas_lancamentos SET status='aprovado', liberar_em=now() WHERE usuario_id=$1 AND tipo='post_instagram'`, [R]);
  t("post aprovado conta (20+15)", (await listRankingMoedas(periodoMes(), { limite: 500 })).find((r) => r.usuarioId === R)?.total === 35);
  await query(`UPDATE moedas_lancamentos SET status='estornado' WHERE usuario_id=$1 AND tipo='post_instagram'`, [R]);
  let bloqueado = false;
  try {
    await query(`INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, status, ref_texto) VALUES ($1,'post_instagram',15,'pendente',$2)`, [R2, link]);
  } catch {
    bloqueado = true;
  }
  t("post estornado não pode ser reenviado", bloqueado);
  await query(`UPDATE usuarios SET moedas_bloqueado = TRUE WHERE id = $1`, [R]);
  t("desclassificado some do ranking", !(await listRankingMoedas(periodoMes(), { limite: 500 })).some((r) => r.usuarioId === R));

  console.log("Vaga compartilhada (índice único por vaga)");
  const vaga = "11111111-1111-1111-1111-111111111111";
  await query(`INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto) VALUES ($1,'compartilhar_vaga',1,$2)`, [R2, vaga]);
  const r = await queryOne(`INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto) VALUES ($1,'compartilhar_vaga',1,$2) ON CONFLICT DO NOTHING RETURNING id`, [R2, vaga]);
  t("a mesma vaga só rende moeda uma vez", r === null || r === undefined);

  await limpar();
  console.log(`\n${ok} verificações passaram.`);
}

main()
  .catch(async (e) => {
    console.error("FALHOU:", e.message);
    await limpar().catch(() => {});
    process.exitCode = 1;
  })
  .finally(() => pool.end());
