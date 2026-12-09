import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import RevealObserver from "@/components/RevealObserver";
import { Icon, Estrelas } from "@/components/Icon";
import { Badge, PlaceholderImg } from "@/components/ui";
import { ESTADOS } from "@/lib/estados";
import { listRanking, type EmpresaRanking } from "@/lib/data/ranking";
import { PESO_ATIVIDADE, PESO_AVALIACAO, PESO_PONTUALIDADE, PESO_RESPOSTA } from "@/lib/ranking";
import { paginaMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ estado?: string }> }): Promise<Metadata> {
  const { estado } = await searchParams;
  const nome = ESTADOS.find((e) => e.sigla === estado)?.nome;
  return paginaMetadata({
    title: nome ? `Melhores fornecedores de festa em ${nome} | Ranking GetFesta` : "Ranking dos melhores fornecedores de festa | GetFesta",
    description:
      "Ranking GetFesta: fornecedores de festas e eventos ordenados por avaliação dos clientes, pontualidade e presença. Veja os melhores do Brasil e do seu estado.",
  });
}

const MEDALHA = ["bg-[#f5c542] text-[#5a4300]", "bg-[#cfd6dd] text-[#3a4550]", "bg-[#e0a878] text-[#5a3317]"];

function Barra({ rotulo, valor, max }: { rotulo: string; valor: number; max: number }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between text-[11px] font-semibold text-muted">
        <span>{rotulo}</span>
        <span className="tabular-nums">{Math.round((valor / max) * 100)}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-alt">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (valor / max) * 100)}%` }} />
      </div>
    </div>
  );
}

function Linha({ e, estadoAtivo }: { e: EmpresaRanking; estadoAtivo?: string }) {
  const top3 = e.posicao <= 3;
  return (
    <li>
      <Link
        href={`/empresa/${e.slug}`}
        className="card-hover flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-nowrap sm:p-5"
      >
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[17px] font-extrabold ${
            top3 ? MEDALHA[e.posicao - 1] : "bg-surface-alt text-muted"
          }`}
        >
          {e.posicao}
        </span>
        {e.logoUrl ? (
          <Image src={e.logoUrl} alt="" width={56} height={56} unoptimized={e.logoUrl.startsWith("/api")} className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover" />
        ) : (
          <PlaceholderImg className="h-14 w-14 shrink-0 rounded-xl" />
        )}
        <div className="min-w-0 flex-1 basis-40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[15px] font-extrabold">{e.nome}</span>
            {e.seloVerificado && <Badge tone="ok">Selo verificado</Badge>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] text-muted">
            <span>{(estadoAtivo ? [estadoAtivo] : e.estados).join(" · ") || "Brasil"}</span>
            {e.avaliacoes > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Estrelas nota={Math.round(e.nota)} /> {e.nota.toFixed(1)} ({e.avaliacoes})
              </span>
            ) : (
              <span>Ainda sem avaliações</span>
            )}
          </div>
        </div>
        <div className="hidden w-[260px] shrink-0 gap-3 md:flex">
          <Barra rotulo="Avaliação" valor={e.pontuacao.avaliacao} max={PESO_AVALIACAO} />
          <Barra rotulo="Pontual" valor={e.pontuacao.pontualidade} max={PESO_PONTUALIDADE} />
          <Barra rotulo="Presença" valor={e.pontuacao.presenca} max={PESO_RESPOSTA + PESO_ATIVIDADE} />
        </div>
        <div className="ml-auto text-right">
          <div className="font-display text-2xl font-extrabold tabular-nums leading-none">{e.pontuacao.total.toFixed(1)}</div>
          <div className="mt-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-2">pontos</div>
        </div>
      </Link>
    </li>
  );
}

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const sp = await searchParams;
  const estado = ESTADOS.find((e) => e.sigla === sp.estado)?.sigla;
  const ranking = await listRanking({ estado, limite: 30 });
  const nomeEstado = ESTADOS.find((e) => e.sigla === estado)?.nome;

  return (
    <div>
      <RevealObserver />
      <section className="bg-[#1f2933] px-6 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-5xl">
          <span className="section-kicker !text-[#ffb08f]">Ranking GetFesta</span>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            Os fornecedores mais bem avaliados {nomeEstado ? `em ${nomeEstado}` : "do Brasil"}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">
            A pontuação mistura o que os clientes acharam, se a empresa chega no horário e se ela responde e está ativa na plataforma. Todo
            mundo é medido pelas mesmas regras.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link
              href="/ranking"
              className={`rounded-full border px-4 py-1.5 text-[13px] font-bold transition-colors ${
                !estado ? "border-white bg-white text-[#1f2933]" : "border-white/30 text-white/80 hover:bg-white/10"
              }`}
            >
              Brasil
            </Link>
            {ESTADOS.map((e) => (
              <Link
                key={e.sigla}
                href={`/ranking?estado=${e.sigla}`}
                className={`rounded-full border px-4 py-1.5 text-[13px] font-bold transition-colors ${
                  estado === e.sigla ? "border-white bg-white text-[#1f2933]" : "border-white/30 text-white/80 hover:bg-white/10"
                }`}
              >
                {e.sigla}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="reveal px-6 py-12 sm:py-16">
        <div className="mx-auto max-w-5xl">
          {ranking.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-10 text-center">
              <Icon name="trophy" className="mx-auto h-10 w-10 text-muted-2" />
              <p className="mt-3 text-[15px] font-bold">Ainda não há empresas com pontuação {nomeEstado ? `em ${nomeEstado}` : "por aqui"}.</p>
              <p className="mt-1 text-[13px] text-muted">As primeiras avaliações e respostas aos pedidos já colocam a sua empresa no ranking.</p>
              <Link href="/cadastro/empresa" className="mt-4 inline-block text-[13px] font-bold text-accent-dark underline">
                Cadastrar minha empresa
              </Link>
            </div>
          ) : (
            <ol className="flex flex-col gap-3">
              {ranking.map((e) => (
                <Linha key={e.empresaId} e={e} estadoAtivo={estado} />
              ))}
            </ol>
          )}

          <div className="mt-12 rounded-2xl border border-border bg-surface-alt/60 p-6 sm:p-8">
            <h2 className="text-lg font-extrabold">Como a pontuação funciona</h2>
            <p className="mt-1 text-[13.5px] text-muted">Vai de 0 a 100 e é recalculada a cada visita.</p>
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-2 text-[14px] font-extrabold">
                  <Icon name="star" className="h-5 w-5 text-accent" /> Avaliação · {PESO_AVALIACAO} pts
                </dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-muted">
                  A nota média que os clientes deram. Poucas avaliações pesam menos: quem tem muitas avaliações boas passa na frente.
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-[14px] font-extrabold">
                  <Icon name="clock" className="h-5 w-5 text-accent" /> Pontualidade · {PESO_PONTUALIDADE} pts
                </dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-muted">
                  Quantas vezes a empresa respeitou o horário, segundo os profissionais contratados e as empresas das permutas.
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-[14px] font-extrabold">
                  <Icon name="chat" className="h-5 w-5 text-accent" /> Presença · {PESO_RESPOSTA + PESO_ATIVIDADE} pts
                </dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-muted">
                  Responde os pedidos que recebe e esteve ativa nos últimos 90 dias, enviando interesses e recebendo avaliações.
                </dd>
              </div>
            </dl>
            <p className="mt-5 text-[12.5px] text-muted">
              Só entram empresas com perfil confirmado e ao menos uma avaliação ou atividade recente. Perfis de profissionais não aparecem em
              rankings públicos, porque ficam visíveis apenas para empresas.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
