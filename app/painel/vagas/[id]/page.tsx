import { periodoVaga } from "@/lib/vaga-horario";
import Link from "next/link";
import { nomeDaVaga } from "@/lib/vaga";
import { Icon } from "@/components/Icon";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import SalvarModeloVagaButton from "@/components/SalvarModeloVagaButton";
import FreelaFavoritoButton from "@/components/FreelaFavoritoButton";
import ConvidarFreelaButton from "@/components/ConvidarFreelaButton";
import { idsDosFreelas, listFreelasParaVaga } from "@/lib/data/freelas";
import ResumoAvaliacaoCandidato from "@/components/profissional/ResumoAvaliacaoCandidato";
import { getAvaliacaoDaVaga, getVagaDaEmpresa, listCandidatosDaVaga } from "@/lib/data/vagas";
import { formatCurrencyBRL, formatDateBR } from "@/lib/format";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Badge } from "@/components/ui";
import { DesfazerSelecaoButton, FinalizarVagaButton, NaoFechouButton, SelecionarCandidatoButton } from "@/components/FecharVagaButton";
import AvaliarProfissionalForm from "@/components/AvaliarProfissionalForm";
import CompartilharVagaButton from "@/components/CompartilharVagaButton";
import EnderecoVagaForm from "@/components/EnderecoVagaForm";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  aberta: "Aberta",
  preenchida: "Preenchida",
  cancelada: "Não preenchida",
};

const CANDIDATURA_LABEL: Record<string, string> = {
  selecionado: "✓ Selecionado",
  recusado: "Não foi dessa vez",
};

export default async function VagaCandidatosPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");

  const { id } = await params;
  const vaga = await getVagaDaEmpresa(id, session.usuarioId);
  if (!vaga) notFound();

  const candidatos = await listCandidatosDaVaga(id, session.usuarioId);
  const planoPago = await empresaTemPlanoPago(session.usuarioId);
  const [favoritos, freelasParaConvidar] = await Promise.all([
    idsDosFreelas(session.usuarioId),
    vaga.status === "aberta" && !vaga.realizada ? listFreelasParaVaga(vaga, session.usuarioId) : Promise.resolve([]),
  ]);
  const selecionados = candidatos.filter((c) => c.status === "selecionado");
  const avaliacoes = await Promise.all(
    selecionados.map((c) => getAvaliacaoDaVaga(id, session.usuarioId, c.profissional_id))
  );

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <div className="flex items-center justify-between">
        <Link href="/painel/vagas" className="text-[12.5px] font-bold text-accent-dark underline">
          ← Minhas vagas
        </Link>
        {vaga.status === "aberta" && (
          <Link href={`/painel/vagas/${vaga.id}/editar`} className="text-[12.5px] font-bold text-accent-dark underline">
            Editar vaga
          </Link>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-dashed border-border-strong px-4 py-3">
        <Link href={`/painel/vagas/nova?repetir=${vaga.id}`} className="text-[13px] font-extrabold text-accent-dark underline">
          ↻ Repetir esta vaga
        </Link>
        {planoPago ? (
          <SalvarModeloVagaButton vagaId={vaga.id} />
        ) : (
          <Link href="/painel" className="text-[12.5px] font-semibold text-muted underline">
            Salvar como modelo (planos Light e Completo)
          </Link>
        )}
      </div>

      <div className="mt-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-extrabold">{nomeDaVaga(vaga)}</h1>
          {vaga.titulo && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-semibold text-muted">{vaga.categoria_nome}</span>}
          <Badge tone={vaga.status === "aberta" ? "ok" : vaga.status === "preenchida" ? "ok" : "muted"}>
            {STATUS_LABEL[vaga.status] ?? vaga.status}
          </Badge>
          {vaga.vagas_desejadas > 1 && (
            <Badge tone="muted">
              {vaga.total_selecionados} de {vaga.vagas_desejadas} preenchidas
            </Badge>
          )}
          {vaga.realizada && vaga.status === "aberta" && <Badge tone="warn">Evento já passou — fechou com alguém?</Badge>}
        </div>
        <p className="mt-1 text-[12.5px] text-muted">
          {vaga.bairro_nome ?? vaga.cidade_nome} · {formatDateBR(vaga.data_evento)} · {periodoVaga(vaga.hora_inicio, Number(vaga.duracao_horas))} ·{" "}
          {vaga.valor ? formatCurrencyBRL(vaga.valor) : "a combinar"}
        </p>
        <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-relaxed">{vaga.descricao}</p>

        <div className="mt-3">
          <CompartilharVagaButton
            vagaId={vaga.id}
            mensagem={`Vaga de ${nomeDaVaga(vaga)} em ${vaga.cidade_nome} pra ${formatDateBR(vaga.data_evento)} - confira na GetFesta:`}
          />
        </div>

        {selecionados.length > 0 && (
          <p className="mt-3 rounded-lg bg-ok-soft p-2.5 text-[12.5px] font-bold text-ok">
            ✓ Fechado com {selecionados.map((s) => s.nome).join(", ")}
          </p>
        )}
        {vaga.status === "cancelada" && (
          <p className="mt-3 rounded-lg bg-surface-alt p-2.5 text-[12.5px] font-semibold text-muted">
            Não fechou com nenhum candidato dessa vez.
          </p>
        )}
        {vaga.status === "aberta" && (
          <div className="mt-3 flex flex-wrap gap-3">
            {selecionados.length > 0 && <FinalizarVagaButton vagaId={vaga.id} />}
            {selecionados.length === 0 && <NaoFechouButton vagaId={vaga.id} />}
          </div>
        )}

        {selecionados.map((s, i) => (
          <AvaliarProfissionalForm
            key={s.profissional_id}
            vagaId={vaga.id}
            profissionalId={s.profissional_id}
            profissionalNome={s.nome}
            avaliacaoAtual={avaliacoes[i]}
          />
        ))}
      </div>

      {vaga.status !== "cancelada" && !vaga.realizada && (
        <EnderecoVagaForm
          vagaId={vaga.id}
          endereco={vaga.endereco}
          instrucoes={vaga.endereco_instrucoes}
          temSelecionado={selecionados.length > 0}
        />
      )}
      {vaga.realizada && vaga.endereco && (
        <p className="mt-4 rounded-xl border border-border bg-surface p-4 text-[13px]">
          <b>Endereço:</b> {vaga.endereco}
        </p>
      )}

      {vaga.status === "aberta" && !vaga.realizada && (
        <section className="mt-6 rounded-xl border border-border bg-surface p-4" aria-labelledby="convidar-freelas">
          <h2 id="convidar-freelas" className="text-[13px] font-extrabold">
            💌 Convidar um dos meus freelas
          </h2>
          {freelasParaConvidar.length === 0 ? (
            <p className="mt-1 text-[12.5px] text-muted">
              Você ainda não tem freelas salvos para esta função. Salve quem trabalhar bem com você (botão ☆ ao lado de cada candidato) e, na próxima vaga, convide direto.{" "}
              <Link href="/painel/freelas" className="font-bold text-accent-dark underline">
                Ver meus freelas
              </Link>
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {freelasParaConvidar.map((f) => (
                <li key={f.profissional_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-alt px-3 py-2">
                  <div className="min-w-0">
                    <Link href={`/profissional/${f.slug}`} className="text-[13.5px] font-bold hover:underline">
                      {f.nome}
                    </Link>
                    <p className="text-[11.5px] text-muted">
                      {f.nota_media ? `⭐ ${f.nota_media.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} (${f.total_avaliacoes})` : "Sem avaliações"}
                      {f.trabalhos_juntos > 0 && ` · ${f.trabalhos_juntos}x com você`}
                      {f.ocupado && <span className="font-semibold text-note-text"> · já tem compromisso nesta data</span>}
                      {f.candidatou && <span className="font-semibold text-ok"> · já se candidatou</span>}
                    </p>
                  </div>
                  {!f.candidatou && <ConvidarFreelaButton vagaId={vaga.id} profissionalId={f.profissional_id} convidado={f.convidado} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <h2 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wide text-muted-2">
        Candidatos ({candidatos.length})
      </h2>
      <div className="flex flex-col gap-2.5">
        {candidatos.map((c) => (
          <div key={c.profissional_id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
            <Link href={`/profissional/${c.profissional_slug}`} className="flex items-center gap-3 hover:underline">
              {c.foto_perfil_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img loading="lazy" decoding="async" src={c.foto_perfil_url} alt={c.nome} className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft font-display text-sm font-extrabold text-accent-dark">
                  {c.nome[0]?.toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-[13px] font-bold">
                  {c.nome} {c.status === "selecionado" && <span className="text-ok">✓</span>}
                </div>
                <div className="text-[11px] text-muted">
                  candidatou-se em {formatDateBR(c.candidatado_em)}
                  {c.status !== "candidatado" && ` · ${CANDIDATURA_LABEL[c.status] ?? c.status}`}
                </div>
                <ResumoAvaliacaoCandidato nota={c.nota_media} total={c.total_avaliacoes} motivos={c.motivos} />
              </div>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <FreelaFavoritoButton profissionalId={c.profissional_id} inicial={favoritos.has(c.profissional_id)} compacto />
              {c.telefone && (
                <a
                  href={buildWhatsAppLink(c.telefone, `Olá ${c.nome}! Vi seu interesse na vaga que publiquei na GetFesta.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-accent-strong px-3 py-1.5 text-[12px] font-bold text-white hover:bg-accent-dark"
                >
                  <Icon name="chat" className="h-4 w-4" /> WhatsApp
                </a>
              )}
              {c.status === "selecionado" && <DesfazerSelecaoButton vagaId={vaga.id} profissionalId={c.profissional_id} />}
              {c.status === "candidatado" && vaga.status === "aberta" && (
                <SelecionarCandidatoButton vagaId={vaga.id} profissionalId={c.profissional_id} />
              )}
            </div>
          </div>
        ))}
        {candidatos.length === 0 && (
          <p className="text-sm text-muted">Nenhum candidato ainda — profissionais compatíveis já estão vendo essa vaga.</p>
        )}
      </div>
    </div>
  );
}
