import { periodoVaga } from "@/lib/vaga-horario";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { IrParaAba } from "@/components/ProfissionalTabs";
import CandidatarVagaButton from "@/components/CandidatarVagaButton";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { formatCurrencyBRL } from "@/lib/format";
import { nomeDaVaga } from "@/lib/vaga";
import type { VagaProfissional } from "@/components/VagasProfissionalLista";
import type { AvaliacaoPendente } from "@/lib/data/avaliacoes-empresa";
import type { ResumoAvaliacoes } from "@/lib/data/profissionais";
import MinhasAvaliacoes from "@/components/profissional/MinhasAvaliacoes";

const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

export type ItemPerfil = { rotulo: string; feito: boolean; detalhe?: string; aba: "perfil" | "galeria"; ancora?: string };

type Props = {
  nome: string;
  funcoes: string[];
  cidade: string | null;
  /** YYYY-MM-DD, fuso de Brasília */
  hoje: string;
  /** hora atual em Brasília (0-23) */
  hora: number;
  vagas: VagaProfissional[];
  avaliacoesPendentes: AvaliacaoPendente[];
  semCpf: boolean;
  catalogoIncompleto: boolean;
  itensPerfil: ItemPerfil[];
  numeros: { emAnalise: number; trabalhos: number; nota: number | null; totalAvaliacoes: number };
  avaliacoes: ResumoAvaliacoes;
};

function diasEntre(de: string, ate: string) {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
}

const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Aba "Início" do profissional: a primeira tela ao entrar, com o que precisa
 * de atenção, o próximo evento, vagas novas, perfil e números. Tudo calculado
 * a partir dos dados que a página já carrega. */
export default function InicioProfissional(p: Props) {
  const primeiroNome = p.nome.trim().split(/\s+/)[0] ?? p.nome;
  const saudacao = p.hora < 12 ? "Bom dia" : p.hora < 18 ? "Boa tarde" : "Boa noite";
  const [a, m, d] = p.hoje.split("-").map(Number);
  const diaSemana = DIAS_SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  const dataHoje = `${diaSemana}, ${d} de ${MESES_LONGOS[m - 1]}`;

  const selecionadas = p.vagas
    .filter((v) => v.candidatura_status === "selecionado" && v.data_evento >= p.hoje)
    .sort((x, y) => (x.data_evento + x.hora_inicio).localeCompare(y.data_evento + y.hora_inicio));
  const proximo = selecionadas[0] ?? null;

  const abertas = p.vagas.filter((v) => v.status === "aberta" && v.data_evento >= p.hoje && v.candidatura_status !== "selecionado");
  const novas = abertas
    .filter((v) => !v.ja_candidatado)
    .sort((x, y) => Number(y.nao_vista) - Number(x.nao_vista) || y.criado_em.localeCompare(x.criado_em))
    .slice(0, 3);

  const feitos = p.itensPerfil.filter((i) => i.feito).length;
  const pct = p.itensPerfil.length ? Math.round((feitos / p.itensPerfil.length) * 100) : 100;
  const faltam = p.itensPerfil.filter((i) => !i.feito);

  const temAtencao = selecionadas.length > 0 || p.avaliacoesPendentes.length > 0 || p.semCpf || p.catalogoIncompleto;

  return (
    <div className="mt-2 flex flex-col gap-6 lg:mt-0">
      {/* saudação */}
      <section>
        <p className="text-[13.5px] text-muted">{dataHoje}</p>
        <h1 className="mt-0.5 font-display text-[26px] font-extrabold leading-tight sm:text-[30px]">
          {saudacao}, {primeiroNome}
        </h1>
        {(p.funcoes.length > 0 || p.cidade) && (
          <p className="mt-1 text-[13.5px] text-muted">
            {p.funcoes.join(", ")}
            {p.funcoes.length > 0 && p.cidade ? " · " : ""}
            {p.cidade}
          </p>
        )}
      </section>

      {/* precisa da sua atenção */}
      {temAtencao && (
        <section aria-labelledby="inicio-atencao" className="flex flex-col gap-2">
          <h2 id="inicio-atencao" className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted">
            Precisa da sua atenção
          </h2>
          <div className="grid gap-2 lg:grid-cols-2">
            {selecionadas.map((v) => (
              <Aviso
                key={v.id}
                tom="ok"
                icone="check"
                titulo="Você foi escolhido(a)!"
                texto={`${nomeDaVaga(v)} · ${v.empresa_nome_fantasia} · ${v.data_evento.slice(8, 10)}/${v.data_evento.slice(5, 7)}`}
                acao={<IrParaAba tabId="vagas" className={acaoClasse("ok")}>Ver</IrParaAba>}
              />
            ))}
            {p.avaliacoesPendentes.slice(0, 2).map((av) => (
              <Aviso
                key={av.vaga_id}
                tom="neutro"
                icone="star"
                titulo={`Como foi com a ${av.empresa_nome}?`}
                texto="Avaliação anônima, leva 1 minuto"
                acao={
                  <Link href={`/perfil-profissional/avaliar/${av.vaga_id}`} className={acaoClasse("neutro")}>
                    Avaliar
                  </Link>
                }
              />
            ))}
            {p.catalogoIncompleto && (
              <Aviso
                tom="alerta"
                icone="alert"
                titulo="Complete seu catálogo"
                texto="Sem bairro e funções, as empresas não te encontram"
                acao={<IrParaAba tabId="perfil" className={acaoClasse("alerta")}>Completar</IrParaAba>}
              />
            )}
            {p.semCpf && (
              <Aviso
                tom="alerta"
                icone="alert"
                titulo="Falta o seu CPF"
                texto="Protege sua conta contra perfis falsos"
                acao={<IrParaAba tabId="perfil" className={acaoClasse("alerta")}>Completar</IrParaAba>}
              />
            )}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {/* próximo evento */}
          {proximo ? <ProximoEvento v={proximo} hoje={p.hoje} /> : <SemEvento />}

          {/* vagas novas */}
          <section aria-labelledby="inicio-vagas" className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="inicio-vagas" className="font-display text-[18px] font-extrabold">
                Vagas novas para você
              </h2>
              {abertas.length > 0 && (
                <IrParaAba tabId="vagas" className="min-h-9 text-[13px] font-bold text-accent-dark hover:underline">
                  Ver todas ({abertas.length})
                </IrParaAba>
              )}
            </div>
            {novas.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border-strong bg-surface p-5 text-[13.5px] leading-relaxed text-muted">
                Nenhuma vaga nova da sua função na sua região agora. Assim que surgir, ela aparece aqui
                {" "}e você recebe um aviso, se tiver ativado as notificações ou o WhatsApp.
              </p>
            ) : (
              novas.map((v) => (
                <article key={v.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
                  <div className="min-w-[200px] flex-1">
                    {v.nao_vista && (
                      <span className="mb-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent-dark">Nova</span>
                    )}
                    <Link href={`/vaga/${v.id}`} className="block text-[15px] font-bold hover:underline">
                      {nomeDaVaga(v)}
                    </Link>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {v.empresa_nome_fantasia} · {v.data_evento.slice(8, 10)}/{v.data_evento.slice(5, 7)} às {v.hora_inicio.slice(0, 5)} ·{" "}
                      {v.bairro_nome ?? v.cidade_nome}
                    </p>
                  </div>
                  <span className="font-display text-[15px] font-extrabold">{v.valor ? formatCurrencyBRL(v.valor) : "A combinar"}</span>
                  <CandidatarVagaButton vagaId={v.id} />
                </article>
              ))
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {/* seus números */}
          <section aria-labelledby="inicio-numeros" className="flex flex-col gap-2.5">
            <h2 id="inicio-numeros" className="font-display text-[18px] font-extrabold">
              Seus números
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <Numero valor={p.numeros.emAnalise} rotulo="Candidaturas em análise" />
              <Numero valor={p.numeros.trabalhos} rotulo="Trabalhos feitos" />
              <Numero
                valor={p.numeros.nota ? p.numeros.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 }) : "—"}
                rotulo={p.numeros.totalAvaliacoes ? `Nota (${p.numeros.totalAvaliacoes} avaliações)` : "Nota das empresas"}
              />
            </div>
          </section>

          <MinhasAvaliacoes resumo={p.avaliacoes} />

          {/* perfil completo */}
          <section aria-labelledby="inicio-perfil" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="inicio-perfil" className="font-display text-[17px] font-extrabold">
                {pct === 100 ? "Seu perfil está completo" : `Seu perfil está ${pct}% completo`}
              </h2>
              <span className="font-display font-extrabold text-accent-dark">{pct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-alt" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Perfil completo">
              <div className={`h-full rounded-full ${pct === 100 ? "bg-ok" : "bg-accent"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[13px] text-muted">
              {pct === 100 ? "Ótimo! Perfis completos são os mais escolhidos pelas empresas." : "Perfis completos são mais escolhidos pelas empresas."}
            </p>
            <ul className="flex flex-col gap-1.5 text-[14px]">
              {p.itensPerfil.map((i) => (
                <li key={i.rotulo} className="flex items-center gap-2.5">
                  {i.feito ? (
                    <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-ok text-white">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                  ) : (
                    <span className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-border-strong" aria-hidden="true" />
                  )}
                  <span className={i.feito ? "text-muted" : "font-semibold"}>
                    {i.rotulo}
                    {i.detalhe && <span className="font-normal text-muted"> ({i.detalhe})</span>}
                    {i.feito && <span className="sr-only"> (feito)</span>}
                  </span>
                </li>
              ))}
            </ul>
            {faltam.length > 0 && (
              <IrParaAba
                tabId={faltam[0].aba}
                ancora={faltam[0].ancora}
                className="flex min-h-11 items-center justify-center rounded-xl border border-border-strong text-[14px] font-bold hover:bg-surface-alt"
              >
                Completar perfil
              </IrParaAba>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

type Tom = "ok" | "neutro" | "alerta";

function acaoClasse(tom: Tom) {
  const cor = tom === "ok" ? "text-ok" : tom === "alerta" ? "text-note-text" : "text-accent-dark";
  return `flex min-h-11 shrink-0 items-center px-2 text-[13px] font-bold hover:underline ${cor}`;
}

function Aviso({ tom, icone, titulo, texto, acao }: { tom: Tom; icone: "check" | "star" | "alert"; titulo: string; texto: string; acao: React.ReactNode }) {
  const caixa =
    tom === "ok" ? "border-ok/30 bg-ok-soft" : tom === "alerta" ? "border-note-border bg-note-bg" : "border-border bg-surface";
  const bola = tom === "ok" ? "bg-ok text-white" : tom === "alerta" ? "bg-gold-soft text-note-text" : "bg-accent-soft text-accent-dark";
  const corTitulo = tom === "ok" ? "text-ok" : tom === "alerta" ? "text-note-text" : "";
  return (
    <div className={`flex items-center gap-3 rounded-2xl border py-2 pl-3.5 pr-2 ${caixa}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bola}`}>
        <Icon name={icone} className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1 py-1">
        <p className={`text-[14px] font-bold leading-snug ${corTitulo}`}>{titulo}</p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{texto}</p>
      </div>
      {acao}
    </div>
  );
}

function Numero({ valor, rotulo }: { valor: string | number; rotulo: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl border border-border bg-surface p-3">
      <span className="font-display text-[22px] font-extrabold leading-tight">{valor}</span>
      <span className="text-[12px] leading-snug text-muted">{rotulo}</span>
    </div>
  );
}

function SemEvento() {
  return (
    <section className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-muted">
        <Icon name="calendar" className="h-6 w-6" />
      </span>
      <div>
        <h2 className="font-display text-[16px] font-extrabold">Nenhum evento marcado</h2>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
          Quando uma empresa escolher você, o evento aparece aqui com data, endereço e contato.
        </p>
      </div>
    </section>
  );
}

function ProximoEvento({ v, hoje }: { v: VagaProfissional; hoje: string }) {
  const dias = diasEntre(hoje, v.data_evento);
  const quando = dias === 0 ? "É hoje!" : dias === 1 ? "É amanhã" : `Faltam ${dias} dias`;
  const [, mes, dia] = v.data_evento.split("-");
  return (
    <section aria-labelledby="inicio-proximo" className="flex flex-col gap-4 rounded-[22px] bg-[#1f2933] p-5 text-white">
      <div className="flex items-center justify-between gap-3">
        <h2 id="inicio-proximo" className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#ff9a7f]">
          Seu próximo evento
        </h2>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-bold">{quando}</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-[60px] shrink-0 flex-col items-center justify-center rounded-2xl bg-accent">
          <span className="font-display text-[24px] font-extrabold leading-none">{dia}</span>
          <span className="text-[11px] font-bold tracking-wide">{MESES[Number(mes) - 1]}</span>
        </div>
        <div className="min-w-0">
          <p className="font-display text-[19px] font-extrabold leading-tight">{nomeDaVaga(v)}</p>
          <p className="mt-1 text-[13px] text-white/75">
            {v.empresa_nome_fantasia} · {periodoVaga(v.hora_inicio, Number(v.duracao_horas))}
            {v.valor ? ` · ${formatCurrencyBRL(v.valor)}` : ""}
          </p>
        </div>
      </div>
      {v.endereco ? (
        <div className="flex items-start gap-2.5 rounded-xl bg-white/[0.08] p-3">
          <Icon name="pin" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#ff9a7f]" />
          <div className="min-w-0">
            <p className="break-words text-[13.5px] font-semibold leading-snug">{v.endereco}</p>
            {v.endereco_instrucoes && <p className="mt-1 break-words text-[12.5px] text-white/70">{v.endereco_instrucoes}</p>}
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-white/[0.08] p-3 text-[13px] text-white/75">
          {v.bairro_nome ?? v.cidade_nome}. A empresa ainda não informou o endereço completo; você recebe um aviso quando ela preencher.
        </p>
      )}
      <div className="flex gap-2">
        {v.endereco && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.endereco)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-bold text-text"
          >
            <Icon name="pin" className="h-4 w-4" /> Abrir no mapa
          </a>
        )}
        {v.empresa_telefone && (
          <a
            href={buildWhatsAppLink(
              v.empresa_telefone,
              `Olá! Fui selecionado(a) para a vaga de ${nomeDaVaga(v)} do dia ${dia}/${mes} pela GetFesta. Podemos combinar os detalhes?`
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Falar com ${v.empresa_nome_fantasia} no WhatsApp`}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-ok px-4 text-[14px] font-bold text-white ${v.endereco ? "" : "flex-1"}`}
          >
            <Icon name="chat" className="h-[18px] w-[18px]" />
            <span className={v.endereco ? "hidden sm:inline" : ""}>WhatsApp da empresa</span>
          </a>
        )}
      </div>
    </section>
  );
}
