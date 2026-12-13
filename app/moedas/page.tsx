import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getAppUrl } from "@/lib/google-oauth";
import Moeda from "@/components/moedas/Moeda";
import CopiarLinkButton from "@/components/moedas/CopiarLinkButton";
import EnviarPostForm from "@/components/moedas/EnviarPostForm";
import EmblemaNivel from "@/components/moedas/EmblemaNivel";
import PremioMoedasCard from "@/components/moedas/PremioMoedasCard";
import ReenviarEmailForm from "@/components/moedas/ReenviarEmailForm";
import Podio from "@/components/moedas/Podio";
import ContagemRegressiva from "@/components/moedas/ContagemRegressiva";
import { getCodigoIndicacao, getResumoMoedas, listLancamentos, listRankingMoedas, participaDasMoedas, precisaConfirmarEmail } from "@/lib/data/moedas";
import {
  ARROBA_INSTAGRAM,
  HASHTAG_PARCERIA,
  LIMITES,
  MISSOES,
  MOEDAS,
  NIVEIS,
  NOME_GUILDA,
  PREMIOS_TRIMESTRE,
  PREMIO_MES,
  TIPOS_LANCAMENTO,
  chaveMes,
  linkIndicacao,
  periodoMes,
  periodoTrimestre,
  nivelPorMoedas,
  tituloDaPosicao,
} from "@/lib/moedas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moedas GetFesta", robots: { index: false } };

const ROTULO_TIPO = { empresa: "Empresa", profissional: "Profissional", cliente: "Cliente" } as const;
const MEDALHA = ["bg-[#f5c542] text-[#5a4300]", "bg-[#cfd6dd] text-[#3a4550]", "bg-[#e0a878] text-[#5a3317]"];

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

type Linha = Awaited<ReturnType<typeof listRankingMoedas>>[number];

function Lista({ linhas, meuId, vazio, voce }: { linhas: Linha[]; meuId: string; vazio: string; voce?: { posicao: number; total: number } | null }) {
  return (
    <ol className="mt-3 space-y-1.5">
      {linhas.length === 0 && <li className="text-[13px] text-muted">{vazio}</li>}
      {linhas.map((r) => (
        <li
          key={r.usuarioId}
          className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-[13.5px] ${r.usuarioId === meuId ? "bg-accent-soft font-bold" : ""}`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-extrabold ${MEDALHA[r.posicao - 1] ?? "bg-surface-alt text-muted"}`}
          >
            {r.posicao}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {r.nome}
            <span className="ml-1.5 text-[11px] font-normal text-muted-2">{ROTULO_TIPO[r.tipo]}</span>
            {tituloDaPosicao(r.posicao) && <span className="ml-1.5 text-[10.5px] font-bold text-accent-dark">{tituloDaPosicao(r.posicao)}</span>}
          </span>
          <span className="font-extrabold">{r.total}</span>
        </li>
      ))}
      {voce && (
        <li className="mt-2 flex items-center gap-3 rounded-lg border border-dashed border-accent bg-accent-soft px-2 py-1.5 text-[13.5px] font-bold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface text-[11px] font-extrabold text-accent-dark">{voce.posicao}</span>
          <span className="min-w-0 flex-1">Você</span>
          <span className="font-extrabold">{voce.total}</span>
        </li>
      )}
    </ol>
  );
}

export default async function MoedasPage() {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (!participaDasMoedas(session.tipo)) redirect("/");

  const [resumo, codigo, lancamentos, rankMes, rankTri, emailPendente] = await Promise.all([
    getResumoMoedas(session.usuarioId),
    getCodigoIndicacao(session.usuarioId),
    listLancamentos(session.usuarioId),
    listRankingMoedas(periodoMes(), { limite: 10 }),
    listRankingMoedas(periodoTrimestre(), { limite: PREMIOS_TRIMESTRE.quantosLight, trimestre: true }),
    precisaConfirmarEmail(session.usuarioId),
  ]);
  const link = linkIndicacao(getAppUrl(), codigo);
  const premioDoMes = PREMIO_MES.mes === chaveMes();
  const nivel = nivelPorMoedas(resumo.totalGeral);
  const faltaMinimo = Math.max(0, LIMITES.minimoMes - resumo.totalMes);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <PremioMoedasCard usuarioId={session.usuarioId} semBotao />

      {emailPendente && (
        <div role="alert" className="mb-5 rounded-xl border border-note-border bg-note-bg p-4 text-note-text">
          <p className="text-[14px] font-extrabold">Confirme seu e-mail para ganhar moedas</p>
          <p className="mt-1 text-[12.5px]">Enviamos um link para o e-mail do seu cadastro. Enquanto ele não for confirmado, as moedas não são contadas. Confira também a caixa de spam.</p>
          <ReenviarEmailForm />
        </div>
      )}

      <nav aria-label="Atalhos da guilda" className="mb-5 flex flex-wrap gap-2 text-[13px] font-bold">
        <a href="#ranking" className="rounded-full border border-border bg-surface px-3.5 py-1.5 hover:bg-surface-alt">Ver ranking</a>
        <a href="#extrato" className="rounded-full border border-border bg-surface px-3.5 py-1.5 hover:bg-surface-alt">Ver extrato de moedas</a>
        <Link href="/moedas/duvidas" className="rounded-full border border-border bg-surface px-3.5 py-1.5 hover:bg-surface-alt">Como funciona</Link>
      </nav>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase text-muted-2">
            <Moeda className="h-5 w-5" /> Esta temporada
          </p>
          <p className="mt-1 text-[28px] font-extrabold">{resumo.totalMes}</p>
          <p className="text-[12.5px] text-muted">
            {resumo.pendentes > 0 ? `+${resumo.pendentes} em análise ou carência. ` : ""}
            {faltaMinimo > 0 ? `Faltam ${faltaMinimo} para poder concorrer.` : "Você já pode concorrer ao prêmio."}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-[12px] font-bold uppercase text-muted-2">Trimestre · {resumo.trimestre.rotulo}</p>
          <p className="mt-1 text-[28px] font-extrabold">{resumo.totalTrimestre}</p>
          <p className="text-[12.5px] text-muted">
            Mínimo de {LIMITES.minimoTrimestre} moedas, em pelo menos {LIMITES.mesesAtivosTrimestre} dos 3 meses.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-[12px] font-bold uppercase text-muted-2">Pessoas indicadas</p>
          <p className="mt-1 text-[28px] font-extrabold">{resumo.indicados}</p>
          <p className="text-[12.5px] text-muted">Contas criadas pelo seu link.</p>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Trilha de níveis da {NOME_GUILDA}</h2>
        <p className="text-[12.5px] text-muted">O nível vem das moedas confirmadas desde que você entrou. Ele não zera na virada da temporada.</p>
        <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {NIVEIS.map((n) => {
            const conquistado = nivel.atual.numero >= n.numero;
            return (
              <li key={n.numero} className={`flex flex-col items-center rounded-lg border p-2 text-center ${n.numero === nivel.atual.numero ? "border-accent bg-accent-soft" : "border-border"} ${conquistado ? "" : "opacity-45 grayscale"}`}>
                <EmblemaNivel numero={n.numero} cor={n.cor} className="h-10 w-9" />
                <span className="mt-1 text-[11px] font-bold leading-tight">{n.nome}</span>
                <span className="text-[10.5px] text-muted-2">{n.minimo}+ moedas</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-4 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Missão 1 · {MISSOES.indicar.nome}</h2>
        <p className="mt-1 text-[13px] text-muted">
          {MOEDAS.indicacaoCadastro} moedas quando a pessoa confirma o e-mail e mais {MOEDAS.indicacaoAtivacao} quando ela usa a plataforma de
          verdade (publica um pedido ou completa o perfil).
        </p>
        <p className="mt-2 rounded-lg border border-note-border bg-note-bg px-3 py-2 text-[12.5px] font-semibold text-note-text">
          Verificamos a veracidade das informações: contas falsas, cadastros repetidos e indicações da mesma rede não rendem moedas, e as moedas ficam {LIMITES.carenciaIndicacaoDias} dias em carência até a conferência.
        </p>
        <p className="mt-3 break-all rounded-lg bg-surface-alt px-3 py-2 text-[13px] font-semibold">{link}</p>
        <div className="mt-3">
          <CopiarLinkButton link={link} />
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Missão 2 · {MISSOES.postar.nome}</h2>
        <p className="mt-1 text-[13px] text-muted">
          {MOEDAS.postInstagram} moedas por post, reel ou vídeo que marque <strong>{ARROBA_INSTAGRAM}</strong> e use{" "}
          <strong>{HASHTAG_PARCERIA}</strong>. Máximo de {LIMITES.postsPorSemana} por semana. Cole o link aqui e nossa equipe confere.
        </p>
        <EnviarPostForm />
      </section>

      {session.tipo !== "cliente" && (
        <section className="mt-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[16px] font-extrabold">Missão 3 · {MISSOES.vagas.nome}</h2>
          <p className="mt-1 text-[13px] text-muted">
            {MOEDAS.compartilharVaga} moeda por vaga diferente que você compartilhar, até {LIMITES.vagasPorDia} por dia (a mesma vaga rende moeda uma única vez). Máximo de {LIMITES.vagasPorMes} por mês.
          </p>
        </section>
      )}

      {session.tipo === "empresa" && (
        <section className="mt-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[16px] font-extrabold">Bônus · Feedback dos profissionais</h2>
          <p className="mt-1 text-[13px] text-muted">
            {MOEDAS.feedbackDado} moeda para cada profissional de uma vaga que você avaliar (uma vez por profissional e por vaga, até {LIMITES.feedbacksPorMes} por mês). A moeda entra no ranking a partir do dia seguinte ao evento. Seu feedback também libera as moedas do profissional, então avalie quem trabalhou com você.
          </p>
        </section>
      )}

      {session.tipo === "profissional" && (
        <section className="mt-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[16px] font-extrabold">Bônus · Vagas e feedbacks</h2>
          <p className="mt-1 text-[13px] text-muted">
            Quando uma vaga é concluída com você, as moedas entram juntas: {MOEDAS.selecionadoVaga} por ter sido escolhido, {MOEDAS.feedbackRecebido} por receber o feedback da empresa e {MOEDAS.feedbackDado} por enviar o seu feedback da empresa. A vaga só conta depois que (1) você foi selecionado, (2) o evento passou (vale a partir do dia seguinte) e (3) a empresa enviou o feedback sobre você. Cada moeda vale uma vez por vaga, até {LIMITES.selecoesPorMes} seleções e {LIMITES.feedbacksPorMes} feedbacks por mês. Se a empresa não enviar o feedback, a moeda por ter sido escolhido é paga {LIMITES.diasSelecaoSemFeedback} dias depois do evento (as de feedback dependem do feedback). Se a seleção for desfeita ou você desistir da vaga, a moeda é retirada. Envie o seu feedback da empresa: é a sua moeda extra.
          </p>
        </section>
      )}

      <section className="mt-4 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">{session.tipo !== "cliente" ? "Missão 4" : "Missão 3"} · {MISSOES.blog.nome}</h2>
        <p className="mt-1 text-[13px] text-muted">
          {MOEDAS.lerArtigo} moeda por artigo do <Link href="/blog" className="font-bold text-accent-dark underline">blog</Link> que você ler por {LIMITES.leituraSegundos} segundos, rolando a página (o contador aparece num pop-up). Mais {MOEDAS.compartilharArtigo} moeda por artigo que você compartilhar pelo WhatsApp. Cada artigo rende cada moeda uma única vez, até {LIMITES.artigosPorDia} por dia e {LIMITES.artigosPorMes} por mês.
        </p>
      </section>

      <section id="ranking" className="mt-6 grid scroll-mt-24 grid-cols-1 gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[16px] font-extrabold">Quadro de honra · temporada</h2>
          <p className="text-[12.5px] text-muted">{premioDoMes ? `Prêmio: ${PREMIO_MES.titulo}.` : "Os primeiros do mês."}</p>
          <div className="mt-3"><ContagemRegressiva fim={resumo.mes.fim} /></div>
          <div className="mt-3"><Podio top3={rankMes.slice(0, 3)} meuId={session.usuarioId} /></div>
          <Lista
            linhas={rankMes.slice(3)}
            meuId={session.usuarioId}
            vazio={rankMes.length === 0 ? "Ninguém pontuou ainda. Seja o primeiro!" : ""}
            voce={resumo.posicaoMes && resumo.posicaoMes > rankMes.length ? { posicao: resumo.posicaoMes, total: resumo.totalMes } : null}
          />
        </div>
        <div className="min-w-0 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[16px] font-extrabold">Quadro de honra · trimestre</h2>
          <p className="text-[12.5px] text-muted">
            Os {PREMIOS_TRIMESTRE.quantosLight} primeiros ganham {PREMIOS_TRIMESTRE.light}; os {PREMIOS_TRIMESTRE.quantosBrinde} primeiros
            também levam o {PREMIOS_TRIMESTRE.brindes}.
          </p>
          <Lista linhas={rankTri} meuId={session.usuarioId} vazio="Ainda sem pontuação neste trimestre." />
        </div>
      </section>

      <section id="extrato" className="mt-6 scroll-mt-24 rounded-xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-extrabold">Extrato de moedas</h2>
        <p className="text-[12.5px] text-muted">Seu diário de aventuras: cada moeda ganha, em análise ou estornada.</p>
        {lancamentos.length === 0 ? (
          <p className="mt-2 text-[13px] text-muted">Nada por aqui ainda. Comece indicando alguém ou enviando um post.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {lancamentos.map((l) => {
              const emCarencia = l.status === "aprovado" && new Date(l.liberar_em) > new Date();
              const situacao =
                l.status === "pendente"
                  ? "Em análise"
                  : l.status === "recusado"
                    ? "Recusado"
                    : l.status === "estornado"
                      ? "Estornado"
                      : emCarencia
                        ? `Libera em ${fmtData(l.liberar_em)}`
                        : "Confirmado";
              return (
                <li key={l.id} className="flex items-center gap-3 py-2 text-[13.5px]">
                  <span className="w-12 shrink-0 text-[12px] text-muted-2">{fmtData(l.criado_em)}</span>
                  <span className="min-w-0 flex-1">
                    {TIPOS_LANCAMENTO[l.tipo] ?? l.tipo}
                    {l.observacao && <span className="block text-[12px] text-muted">{l.observacao}</span>}
                  </span>
                  <span className="text-[12px] text-muted">{situacao}</span>
                  <span className={`w-10 text-right font-extrabold ${l.pontos < 0 ? "text-danger-dark" : ""}`}>
                    {l.pontos > 0 ? `+${l.pontos}` : l.pontos}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-6 text-center text-[13px]">
        <Link href="/moedas/duvidas" className="font-bold text-accent-dark underline">
          Dúvidas sobre a guilda e as moedas
        </Link>
      </p>
    </div>
  );
}
