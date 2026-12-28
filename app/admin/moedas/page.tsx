import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  listPostsPendentes,
  listRankingMoedas,
  sincronizarIndicacoes,
  sinaisParaRevisao,
} from "@/lib/data/moedas";
import { LIMITES, PREMIOS_TRIMESTRE, PREMIOS_POR_MES, periodoMes, periodoTrimestre } from "@/lib/moedas";
import {
  ajustarMoedas,
  alternarBloqueioMoedas,
  aprovarPostInstagram,
  recusarPostInstagram,
} from "@/lib/actions/moedas";

export const dynamic = "force-dynamic";

const ROTULO = { empresa: "Empresa", profissional: "Profissional", cliente: "Cliente" } as const;
const campo = "rounded-lg border border-border bg-surface px-2 py-1.5 text-[13px]";
const botao = "rounded-full px-3 py-1.5 text-[12.5px] font-bold";

export default async function AdminMoedasPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");
  await sincronizarIndicacoes(true);

  const mes = periodoMes();
  const tri = periodoTrimestre();
  const [posts, rankMes, rankTri] = await Promise.all([
    listPostsPendentes(),
    listRankingMoedas(mes, { limite: 15 }),
    listRankingMoedas(tri, { limite: 15, trimestre: true }),
  ]);
  const sinais = await sinaisParaRevisao([...new Set([...rankMes, ...rankTri].map((r) => r.usuarioId))]);

  const tabela = ({ linhas, titulo, nota }: { linhas: typeof rankMes; titulo: string; nota: string }) => (
    <section className="mt-6 rounded-xl border border-border bg-surface p-5">
      <h2 className="text-[16px] font-extrabold">{titulo}</h2>
      <p className="text-[12.5px] text-muted">{nota}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="text-[11px] uppercase text-muted-2">
            <tr>
              <th className="py-1.5 pr-2">#</th>
              <th className="pr-2">Quem</th>
              <th className="pr-2">Moedas</th>
              <th className="pr-2">Elegível</th>
              <th className="pr-2">Sinais</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-muted">Sem moedas no período.</td>
              </tr>
            )}
            {linhas.map((r) => {
              const s = sinais.get(r.usuarioId);
              const alerta = s && (s.dias_conta < 30 || s.indicados_mesma_rede > 0 || !s.email_verificado);
              return (
                <tr key={r.usuarioId} className="border-t border-border align-top">
                  <td className="py-2 pr-2 font-extrabold">{r.posicao}</td>
                  <td className="pr-2">
                    {r.nome} <span className="text-[11px] text-muted-2">{ROTULO[r.tipo]}</span>
                  </td>
                  <td className="pr-2 font-extrabold">{r.total}</td>
                  <td className="pr-2">{r.elegivel ? "Sim" : "Não"}</td>
                  <td className={`pr-2 text-[12px] ${alerta ? "font-bold text-danger-dark" : "text-muted"}`}>
                    {s ? `${s.dias_conta} dias de conta · ${s.indicados} indicados${s.indicados_mesma_rede ? ` · ${s.indicados_mesma_rede} na mesma rede` : ""}${s.email_verificado ? "" : " · e-mail não confirmado"}` : ""}
                  </td>
                  <td>
                    <form action={alternarBloqueioMoedas}>
                      <input type="hidden" name="usuarioId" value={r.usuarioId} />
                      <button className={`${botao} border border-border text-muted`}>{s?.bloqueado ? "Liberar" : "Desclassificar"}</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <Link href="/admin" className="text-[13px] font-bold text-accent-dark">← Painel administrativo</Link>
      <h1 className="mt-2 text-[24px] font-extrabold">Moedas GetFesta</h1>
      <p className="text-[13.5px] text-muted">
        Prêmios por mês: {PREMIOS_POR_MES.map((p) => `${p.mes} (${p.colocacoes.join("; ")})`).join(" | ")}. Trimestre: {PREMIOS_TRIMESTRE.quantosLight} com {PREMIOS_TRIMESTRE.light}, os{" "}
        {PREMIOS_TRIMESTRE.quantosBrinde} primeiros também com {PREMIOS_TRIMESTRE.brindes}. Cadastre o prêmio de cada mês em lib/moedas.ts (PREMIOS_POR_MES).
      </p>

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Posts do Instagram para aprovar ({posts.length})</h2>
        <p className="text-[12.5px] text-muted">
          Confira: post público, marca @getfesta, usa #parceria e fala do GetFesta. Aprovado aqui, as moedas entram na hora.
        </p>
        {posts.length === 0 && <p className="mt-3 text-[13px] text-muted">Nenhum post na fila.</p>}
        <ul className="mt-3 space-y-3">
          {posts.map((p) => (
            <li key={p.id} className="rounded-lg border border-border p-3">
              <p className="text-[13.5px] font-bold">
                {p.nome} <span className="text-[11px] font-normal text-muted-2">{ROTULO[p.tipo as keyof typeof ROTULO]}</span>
              </p>
              <a href={p.ref_texto} target="_blank" rel="noopener noreferrer" className="break-all text-[12.5px] font-semibold text-accent-dark underline">
                {p.ref_texto}
              </a>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <form action={aprovarPostInstagram}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className={`${botao} bg-ok text-white`}>Aprovar</button>
                </form>
                <form action={recusarPostInstagram} className="flex gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="motivo" placeholder="Motivo (aparece pra pessoa)" className={`${campo} w-56`} />
                  <button className={`${botao} border border-border text-danger-dark`}>Recusar</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {tabela({ linhas: rankMes, titulo: `Ranking do mês · ${mes.rotulo}`, nota: `Mínimo de ${LIMITES.minimoMes} moedas. Antes de entregar o prêmio, veja os sinais (conta nova, mesma rede, e-mail não confirmado).` })}
      {tabela({ linhas: rankTri, titulo: `Ranking do trimestre · ${tri.rotulo}`, nota: `Mínimo de ${LIMITES.minimoTrimestre} moedas e ${LIMITES.minimoMes}+ em ${LIMITES.mesesAtivosTrimestre} dos 3 meses. Um prêmio por pessoa ou CNPJ.` })}

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Ajuste manual</h2>
        <p className="text-[12.5px] text-muted">Use o ID do usuário. Número negativo retira moedas. Fica registrado no histórico da pessoa.</p>
        <form action={ajustarMoedas} className="mt-3 flex flex-wrap gap-2">
          <input name="usuarioId" required placeholder="ID do usuário" className={`${campo} w-72`} />
          <input name="pontos" type="number" required placeholder="Moedas" className={`${campo} w-24`} />
          <input name="motivo" required maxLength={200} placeholder="Motivo" className={`${campo} min-w-0 flex-1`} />
          <button className={`${botao} bg-accent text-white`}>Registrar</button>
        </form>
      </section>
    </main>
  );
}
