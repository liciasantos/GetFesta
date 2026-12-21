import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { getSession } from "@/lib/auth";
import { getMeuPerfilProfissional, listCategoriasProfissionais } from "@/lib/data/profissionais";
import { listCidades } from "@/lib/data/geo";
import { countVagasConcluidasProfissional, listVagasCompativeis, listVagasConcluidasProfissional } from "@/lib/data/vagas";
import { listBloqueiosIndisponibilidade } from "@/lib/data/disponibilidade";
import { getConfiguracoesSite, CONFIG_CONTATO_EMAIL } from "@/lib/data/config";
import AvatarUpload from "@/components/AvatarUpload";
import GaleriaManager from "@/components/GaleriaManager";
import DisponibilidadeCalendar from "@/components/DisponibilidadeCalendar";
import AlterarSenhaForm from "@/components/AlterarSenhaForm";
import ExcluirContaForm from "@/components/ExcluirContaForm";
import WhatsAppAvisos from "@/components/WhatsAppAvisos";
import AlertasVagasForm from "@/components/AlertasVagasForm";
import { getAlertasVagas, getCidadesParaAlerta } from "@/lib/data/alertas-vagas";
import { getResumoAvaliacoesProfissional } from "@/lib/data/profissionais";
import WhatsAppConvite from "@/components/WhatsAppConvite";
import PortfolioPdfUpload from "@/components/PortfolioPdfUpload";
import VideoLinkManager from "@/components/VideoLinkManager";
import {
  adicionarFotoGaleriaProfissional,
  adicionarVideoLinkProfissional,
  atualizarFotoProfissional,
  removerFotoGaleriaProfissional,
  removerVideoLinkProfissional,
} from "@/lib/actions/perfil";
import { excluirContaProfissional } from "@/lib/actions/conta";
import { getLimitesProfissional } from "@/lib/data/limites-profissional";
import { Badge, buttonClass } from "@/components/ui";
import { formatCurrencyBRL, formatDateBR } from "@/lib/format";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import PerfilProfissionalForm from "./PerfilProfissionalForm";
import VagasProfissionalLista, { type VagaProfissional } from "@/components/VagasProfissionalLista";
import FeedbackRapido from "@/components/feedback/FeedbackRapido";
import AnunciosPagos from "@/components/anuncios/AnunciosPagos";
import AppBanner from "@/components/app/AppBanner";
import AvaliacaoPendenteCard from "@/components/avaliacao-empresa/AvaliacaoPendenteCard";
import SituacaoAvaliacao from "@/components/avaliacao-empresa/SituacaoAvaliacao";
import { listAvaliacoesEmpresaPendentes, notasEmpresas, situacaoAvaliacaoVagas } from "@/lib/data/avaliacoes-empresa";
import { jaRespondeuFeedback } from "@/lib/data/feedback";
import { ForaDasAbas, LarguraPorAba, ProfissionalTabsProvider, TabSection, TabShortcutButton } from "@/components/ProfissionalTabs";
import InicioProfissional, { type ItemPerfil } from "@/components/profissional/InicioProfissional";
import { TAB_IDS, type Tab } from "@/lib/profissional-tabs";
import PerfilProfissionalMobileHeader from "@/components/PerfilProfissionalMobileHeader";
import ProfissionalPainelSidebar from "@/components/painel/ProfissionalPainelSidebar";
import Link from "next/link";
import PremioMoedasCard from "@/components/moedas/PremioMoedasCard";
import AlertaSemFoto from "@/components/AlertaSemFoto";

export const dynamic = "force-dynamic";
const VAGAS_CONCLUIDAS_RESUMO = 5;

const DISPONIBILIDADE_LABEL: Record<string, string> = {
  disponivel: "Disponível para novos eventos",
  indisponivel: "Indisponível no momento",
  nao_informado: "Não informado",
};

export default async function PerfilProfissionalPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") redirect("/entrar");

  const sp = await searchParams;
  // "painel" era o nome antigo da aba Início (links antigos continuam funcionando)
  const tabPedida = sp.tab === "painel" ? "inicio" : sp.tab;
  const initialTab: Tab = TAB_IDS.includes(tabPedida as Tab) ? (tabPedida as Tab) : "inicio";

  const [perfil, categorias, cidades, vagas, vagasConcluidas, bloqueiosDisponibilidade, config, limites] = await Promise.all([
    getMeuPerfilProfissional(session.usuarioId),
    listCategoriasProfissionais(),
    listCidades(),
    listVagasCompativeis(session.usuarioId),
    listVagasConcluidasProfissional(session.usuarioId, { limit: VAGAS_CONCLUIDAS_RESUMO }),
    listBloqueiosIndisponibilidade(session.usuarioId),
    getConfiguracoesSite(),
    getLimitesProfissional(session.usuarioId),
  ]);
  if (!perfil) redirect("/entrar");

  const [avaliacoesPendentes, situacaoAvaliacao, notasDasEmpresas, totalTrabalhos, alertasVagas, alertasCidades, resumoAvaliacoes] = await Promise.all([
    listAvaliacoesEmpresaPendentes(session.usuarioId),
    situacaoAvaliacaoVagas(
      session.usuarioId,
      vagasConcluidas.map((v) => v.id)
    ),
    notasEmpresas(vagas.map((v) => v.empresa_id)),
    countVagasConcluidasProfissional(session.usuarioId),
    getAlertasVagas(session.usuarioId),
    getCidadesParaAlerta(session.usuarioId),
    getResumoAvaliacoesProfissional(session.usuarioId),
  ]);

  // Datas como YYYY-MM-DD e "hoje" no fuso de Brasília calculado aqui, no servidor
  // (o componente de lista é client e não deve chamar new Date() no render).
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const diaIso = (d: string | Date) => (typeof d === "string" ? d : d.toISOString()).slice(0, 10);
  const vagasLista: VagaProfissional[] = vagas.map((v) => ({
    id: v.id,
    titulo: v.titulo,
    categoria_nome: v.categoria_nome,
    cidade_nome: v.cidade_nome,
    bairro_nome: v.bairro_nome,
    empresa_nome_fantasia: v.empresa_nome_fantasia,
    empresa_telefone: v.empresa_telefone,
    endereco: v.endereco,
    endereco_instrucoes: v.endereco_instrucoes,
    data_evento: diaIso(v.data_evento),
    hora_inicio: v.hora_inicio,
    duracao_horas: Number(v.duracao_horas),
    valor: v.valor,
    descricao: v.descricao,
    criado_em: diaIso(v.criado_em),
    status: v.status,
    candidatura_status: v.candidatura_status,
    ja_candidatado: v.ja_candidatado,
    vagas_desejadas: v.vagas_desejadas,
    vagas_selecionadas: v.vagas_selecionadas,
    nao_vista: v.nao_vista,
    empresa_nota: notasDasEmpresas[v.empresa_id] ?? null,
  }));

  const emailContato = config[CONFIG_CONTATO_EMAIL];
  const assuntoDestaque = encodeURIComponent("Quero destacar meu perfil na GetFesta");
  const corpoDestaque = encodeURIComponent(
    `Olá! Sou ${perfil.nome} e quero saber mais sobre como destacar meu perfil profissional na GetFesta.`
  );

  // Cadastro via Google não pede bairro/funcoes - avisa que falta completar.
  // Reaproveitado no cabeçalho desktop (abaixo) e no mobile (dentro do
  // PerfilProfissionalMobileHeader), pra não duplicar a lógica da condição.
  const avisoCatalogoIncompleto =
    !perfil.bairro_id || perfil.categorias.length === 0 ? (
      <div className="rounded-lg border border-dashed border-border-strong bg-[#efece5] p-3 text-[12.5px] text-muted">
        <Icon name="alert" className="mr-1 h-4 w-4" />Falta completar seu catálogo pra empresas te encontrarem:{" "}
        {!perfil.bairro_id && <b className="text-text">bairro</b>}
        {!perfil.bairro_id && perfil.categorias.length === 0 && " e "}
        {perfil.categorias.length === 0 && <b className="text-text">funções que você exerce</b>} — preencha no
        formulário abaixo.
      </div>
    ) : null;

  // Aviso separado do de cima: esse é sobre segurança da conta (evitar
  // perfil falso), não sobre aparecer melhor pra empresa - contas antigas
  // sem CPF continuam funcionando normalmente, só com esse lembrete.
  const avisoCpfFaltando = !perfil.cpf ? (
    <div className="rounded-lg border border-dashed border-border-strong bg-[#efece5] p-3 text-[12.5px] text-muted">
      <Icon name="alert" className="mr-1 h-4 w-4" />Falta completar seu <b className="text-text">CPF</b> pra manter sua conta segura contra perfis falsos —
      preencha no formulário abaixo.
    </div>
  ) : null;

  const avisoCompletarCatalogo =
    avisoCatalogoIncompleto || avisoCpfFaltando ? (
      <>
        {avisoCatalogoIncompleto}
        {avisoCpfFaltando && <div className={avisoCatalogoIncompleto ? "mt-2" : ""}>{avisoCpfFaltando}</div>}
      </>
    ) : null;

  // Selecionado e o evento ainda vai acontecer: banner no topo, em todas as abas,
  // pra ele ver assim que entrar (a lista completa fica na aba Vagas).
  const selecionadasProximas = vagasLista.filter((v) => v.candidatura_status === "selecionado" && v.data_evento >= hoje);
  // vagas publicadas depois da última visita à aba Vagas - somam no selo até ele abrir a aba
  const temCandidatura = vagasLista.some((v) => v.ja_candidatado);
  const feedbackCandidaturaRespondido = temCandidatura ? await jaRespondeuFeedback(session.usuarioId, "candidatura") : true;
  const vagasNaoVistas = vagasLista.filter((v) => v.nao_vista).length;

  const candidaturasEmAnalise = vagas.filter(
    (v) => v.ja_candidatado && v.candidatura_status !== "selecionado" && v.candidatura_status !== "recusado"
  ).length;

  // aba Início: o que falta no perfil (perfil completo é mais escolhido)
  const horaBrasilia = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date())
  );
  const minimoFotos = Math.min(3, limites.maxFotos);
  const itensPerfil: ItemPerfil[] = [
    { rotulo: "Foto de perfil", feito: !!perfil.foto_perfil_url, aba: "perfil" },
    { rotulo: "Funções e região", feito: !!perfil.bairro_id && perfil.categorias.length > 0, aba: "perfil" },
    { rotulo: "CPF", feito: !!perfil.cpf, aba: "perfil" },
    { rotulo: "Tempo de experiência", feito: perfil.tempo_experiencia_meses !== null, aba: "perfil" },
    ...(minimoFotos > 0
      ? [
          {
            rotulo: "Fotos na galeria",
            feito: perfil.galeria.length >= minimoFotos,
            detalhe: `${perfil.galeria.length} de ${limites.maxFotos}`,
            aba: "galeria" as const,
          },
        ]
      : []),
    ...(limites.maxVideos > 0
      ? [{ rotulo: "Vídeo de apresentação", feito: perfil.videoLinks.length > 0, aba: "galeria" as const }]
      : []),
  ];

  return (
    <ProfissionalTabsProvider
      initialTab={initialTab}
      vagasBadge={selecionadasProximas.length + vagasNaoVistas}
      vagasNaoVistas={vagasNaoVistas}
    >
    <div className="lg:flex lg:items-start lg:gap-6 lg:pl-6 lg:pt-8">
      <ProfissionalPainelSidebar />
      <div className="min-w-0 flex-1">
      <LarguraPorAba>
      <ForaDasAbas abas={["inicio"]}>
      <div className="hidden sm:block">
        <h1 className="text-xl font-extrabold">Meu catálogo profissional</h1>
        <p className="mt-1 text-sm text-muted">
          Seu perfil não aparece para clientes finais — só empresas autenticadas na GetFesta podem ver e te contatar.
        </p>
        {avisoCompletarCatalogo && <div className="mt-4">{avisoCompletarCatalogo}</div>}
      </div>
      </ForaDasAbas>

      <PerfilProfissionalMobileHeader
        nome={perfil.nome}
        fotoPerfilUrl={perfil.foto_perfil_url}
        disponibilidadeLabel={DISPONIBILIDADE_LABEL[perfil.disponibilidade_status]}
        aviso={avisoCompletarCatalogo}
        atualizarFoto={atualizarFotoProfissional}
      />

      {/* avisos que o Início já mostra do jeito dele: aparecem nas outras abas */}
      <ForaDasAbas abas={["inicio", "vagas"]}>
      {selecionadasProximas.length > 0 && (
        <div className="mt-6 rounded-2xl border-2 border-ok bg-ok-soft p-4">
          <p className="flex items-center gap-1.5 text-[14px] font-extrabold text-ok">
            <Icon name="party" className="h-4 w-4" />
            {selecionadasProximas.length === 1
              ? "Você foi selecionado(a) para uma vaga!"
              : `Você foi selecionado(a) para ${selecionadasProximas.length} vagas!`}
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-[13px] text-text">
            {selecionadasProximas.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3">
                <span>
                  <b>{v.titulo?.trim() || v.categoria_nome}</b> · {v.empresa_nome_fantasia} ·{" "}
                  {v.data_evento.split("-").reverse().join("/")} às {v.hora_inicio.slice(0, 5)}
                </span>
                {v.empresa_telefone && (
                  <a
                    href={buildWhatsAppLink(
                      v.empresa_telefone,
                      `Olá! Fui selecionado(a) para a vaga de ${v.titulo?.trim() || v.categoria_nome} do dia ${v.data_evento.split("-").reverse().join("/")} pela GetFesta. Podemos combinar os detalhes?`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Falar com ${v.empresa_nome_fantasia} no WhatsApp`}
                    title={`Falar com ${v.empresa_nome_fantasia} no WhatsApp`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ok text-white shadow-sm hover:bg-ok/90"
                  >
                    <Icon name="chat" className="h-[18px] w-[18px]" />
                  </a>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <TabShortcutButton tabId="vagas" label="Ver detalhes na aba Vagas" />
          </div>
        </div>
      )}

      </ForaDasAbas>
      <ForaDasAbas abas={["inicio"]}>
        <AvaliacaoPendenteCard pendentes={avaliacoesPendentes} />
      </ForaDasAbas>

      <TabSection tab="inicio">
        <div className="mt-5">
          {!perfil.foto_perfil_url && <AlertaSemFoto tipo="profissional" acao={<TabShortcutButton tabId="perfil" label="Adicionar minha foto" />} />}
          <PremioMoedasCard usuarioId={session.usuarioId} />
        </div>
        <InicioProfissional
          nome={perfil.nome}
          funcoes={perfil.categorias.map((c) => c.nome)}
          cidade={perfil.cidade_nome}
          hoje={hoje}
          hora={horaBrasilia}
          vagas={vagasLista}
          avaliacoesPendentes={avaliacoesPendentes}
          semCpf={!perfil.cpf}
          catalogoIncompleto={!perfil.bairro_id || perfil.categorias.length === 0}
          itensPerfil={itensPerfil}
          avaliacoes={resumoAvaliacoes}
          numeros={{
            emAnalise: candidaturasEmAnalise,
            trabalhos: totalTrabalhos,
            nota: perfil.nota_media ? Number(perfil.nota_media) : null,
            totalAvaliacoes: perfil.total_avaliacoes,
          }}
        />
      </TabSection>

      <TabSection tab="perfil">
      <div className="mt-6 hidden items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 sm:flex">
        <AvatarUpload initialUrl={perfil.foto_perfil_url} name={perfil.nome} action={atualizarFotoProfissional} />
        <Badge tone={perfil.disponibilidade_status === "disponivel" ? "ok" : "muted"}>
          {DISPONIBILIDADE_LABEL[perfil.disponibilidade_status]}
        </Badge>
      </div>

      <div id="plano-upsell" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent bg-accent-soft p-5">
        <div>
          <h2 className="text-[14px] font-bold text-accent-dark">
            {limites.planoTipo === "premium"
              ? "Você está no plano Premium"
              : limites.planoTipo === "light"
                ? "Você está no plano Light — quer mais?"
                : "Torne-se Light ou Premium e se destaque"}
          </h2>
          <p className="mt-1 text-[12.5px] text-accent-dark">
            {limites.planoTipo === "premium"
              ? "Você tem direito a 10 fotos, 1 PDF, 3 vídeos e pode entrar em contato com as empresas pelo WhatsApp."
              : limites.planoTipo === "light"
                ? "Você tem direito a 6 fotos e 1 PDF. No Premium (R$18/mês) são 10 fotos, 3 vídeos e contato direto com empresas via WhatsApp."
                : "Plano Light (R$9,90/mês): 6 fotos + 1 PDF. Plano Premium (R$18/mês): 10 fotos, 1 PDF, 3 vídeos e contato direto com empresas via WhatsApp."}
            {limites.viaBonusLancamento && limites.bonusExpiraEm && (
              <>
                {" "}
                Você está no bônus de lançamento (Light grátis) até {formatDateBR(limites.bonusExpiraEm)}.
              </>
            )}
          </p>
        </div>
        <a
          href={`mailto:${emailContato}?subject=${assuntoDestaque}&body=${corpoDestaque}`}
          className={buttonClass("primary", "sm")}
        >
          Entrar em contato por e-mail
        </a>
      </div>
      </TabSection>

      <TabSection tab="vagas">
      <h2 className="mb-1 mt-8 text-xs font-bold uppercase tracking-wide text-muted">
        Vagas compatíveis e minhas candidaturas
      </h2>
      {temCandidatura && <FeedbackRapido contexto="candidatura" jaRespondeu={feedbackCandidaturaRespondido} className="mb-4 mt-3" />}
      <VagasProfissionalLista vagas={vagasLista} hoje={hoje} />

      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-2">Vagas concluídas</h2>
          <Link href="/perfil-profissional/vagas-concluidas" className="text-[11.5px] font-bold text-accent-dark underline">
            Ver histórico completo →
          </Link>
        </div>
        {vagasConcluidas.length === 0 ? (
          <p className="text-[12.5px] text-muted">Nenhuma vaga concluída ainda.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {vagasConcluidas.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5 text-[12.5px]">
                <div>
                  <span className="font-bold">{v.categoria_nome}</span> · {v.empresa_nome_fantasia}
                  <div className="text-[11px] text-muted-2">{formatDateBR(v.data_evento)}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="whitespace-nowrap text-[11px] font-semibold text-muted-2">
                    {v.valor ? formatCurrencyBRL(v.valor) : "Valor a combinar"}
                  </span>
                  <SituacaoAvaliacao vagaId={v.id} situacao={situacaoAvaliacao[v.id]} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </TabSection>

      <TabSection tab="galeria">
      <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wide text-muted-2">Portfolio</h2>
      <div className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Fotos (até {limites.maxFotos})</h2>
        <GaleriaManager
          fotos={perfil.galeria}
          onAdd={adicionarFotoGaleriaProfissional}
          onRemove={removerFotoGaleriaProfissional}
          limite={limites.maxFotos}
          colsMobile={2}
        />
      </div>

      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Portfólio/currículo (PDF)</h2>
        <PortfolioPdfUpload nomeAtual={perfil.portfolio_pdf_nome} elegivel={limites.podePdf} />
      </div>

      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Vídeos de performance (Premium)</h2>
        <VideoLinkManager
          videos={perfil.videoLinks}
          limite={limites.maxVideos}
          onAdd={adicionarVideoLinkProfissional}
          onRemove={removerVideoLinkProfissional}
        />
      </div>
      </TabSection>

      <TabSection tab="calendario">
      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Calendário de disponibilidade</h2>
        <DisponibilidadeCalendar bloqueiosIniciais={bloqueiosDisponibilidade} />
      </div>
      </TabSection>

      <TabSection tab="perfil">
      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <PerfilProfissionalForm perfil={perfil} categorias={categorias} cidades={cidades} />
      </div>

      {alertasCidades.estado && (
        <div id="alertas-vagas" className="mt-5 rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Alertas de vagas</h2>
          <AlertasVagasForm alertas={alertasVagas} cidades={alertasCidades.cidades} estado={alertasCidades.estado} />
        </div>
      )}

      <WhatsAppAvisos usuarioId={session.usuarioId} tipo="profissional" />

      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-2">Alterar senha</h2>
        <AlterarSenhaForm />
      </div>

      <div className="mt-5 rounded-xl border border-danger-soft bg-surface p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-danger-dark">Excluir conta</h2>
        <ExcluirContaForm
          action={excluirContaProfissional}
          aviso="Essa ação é definitiva: seu catálogo, galeria, avaliações, vagas e assinatura serão apagados e não podem ser recuperados."
        />
      </div>
      </TabSection>

      {/* fora das abas: aparece em qualquer aba (a "Perfil" é a que abre por
          padrão e a "Painel" não existe no menu do celular) */}
      <AppBanner publico="profissional" dispensavel className="mt-10" />
      <AnunciosPagos local="painel_profissional" colunas={2} className="mt-10" />
      </LarguraPorAba>
      </div>
    </div>
      <WhatsAppConvite usuarioId={session.usuarioId} tipo="profissional" perfilHref="/perfil-profissional?tab=perfil#whatsapp" />
    </ProfissionalTabsProvider>
  );
}
