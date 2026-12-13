import type { Metadata } from "next";
import { nomeDaVaga } from "@/lib/vaga";
import { periodoVaga } from "@/lib/vaga-horario";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getVagaPublica, getCandidaturaStatus, getEnderecoVagaSelecionado } from "@/lib/data/vagas";
import { EnderecoEvento } from "@/components/VagasProfissionalLista";
import { formatCurrencyBRL, formatDateBR } from "@/lib/format";
import { Badge, buttonClass } from "@/components/ui";
import CandidatarVagaButton from "@/components/CandidatarVagaButton";
import RetirarCandidaturaButton from "@/components/RetirarCandidaturaButton";
import CompartilharVagaButton from "@/components/CompartilharVagaButton";
import { paginaMetadata } from "@/lib/seo";
import ReputacaoEmpresa from "@/components/avaliacao-empresa/ReputacaoEmpresa";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  aberta: "Aberta",
  preenchida: "Preenchida",
  cancelada: "Encerrada",
};

const SEXO_LABEL: Record<string, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  indiferente: "Indiferente",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const vaga = await getVagaPublica(id);
  if (!vaga) return {};

  const titulo = `Vaga de ${nomeDaVaga(vaga)} em ${vaga.cidade_nome} — ${vaga.empresa_nome_fantasia} | GetFesta`;
  const descricao = `${vaga.empresa_nome_fantasia} procura ${vaga.categoria_nome} pra ${formatDateBR(vaga.data_evento)}, em ${vaga.cidade_nome}. Candidate-se pela GetFesta.`;
  return paginaMetadata({ title: titulo, description: descricao });
}

/** Página pública de uma vaga - existe pra dar um link compartilhável (ver
 * CompartilharVagaButton), já que o feed normal de vagas só mostra pra
 * profissionais compatíveis (mesma categoria/estado/sexo). Qualquer pessoa
 * pode abrir; só quem está logado como profissional vê o botão de
 * candidatura. */
export default async function VagaPublicaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vaga = await getVagaPublica(id);
  if (!vaga) notFound();

  const session = await getSession();
  const candidaturaStatus =
    session?.tipo === "profissional" ? await getCandidaturaStatus(id, session.usuarioId) : null;
  const souDono = session?.tipo === "empresa" && session.usuarioId === vaga.empresa_id;
  // endereço completo: só para o profissional selecionado
  const endereco =
    candidaturaStatus === "selecionado" && session ? await getEnderecoVagaSelecionado(id, session.usuarioId) : null;

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-extrabold">{nomeDaVaga(vaga)}</h1>
          {vaga.titulo && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-semibold text-muted">{vaga.categoria_nome}</span>}
          <Badge tone={vaga.status === "aberta" ? "ok" : vaga.status === "preenchida" ? "ok" : "muted"}>
            {STATUS_LABEL[vaga.status] ?? vaga.status}
          </Badge>
          {vaga.vagas_desejadas > 1 && (
            <Badge tone="muted">
              {vaga.vagas_selecionadas} de {vaga.vagas_desejadas} preenchidas
            </Badge>
          )}
        </div>

        <p className="mt-1 text-[12.5px] text-muted">
          Publicada por{" "}
          <Link href={`/empresa/${vaga.empresa_slug}`} className="font-bold text-accent-dark underline">
            {vaga.empresa_nome_fantasia}
          </Link>
        </p>

        <p className="mt-3 text-[12.5px] text-muted">
          {vaga.bairro_nome ?? vaga.cidade_nome} · {formatDateBR(vaga.data_evento)} · {periodoVaga(vaga.hora_inicio, Number(vaga.duracao_horas))} ·{" "}
          {vaga.valor ? formatCurrencyBRL(vaga.valor) : "Valor a combinar"}
        </p>
        <p className="mt-1 text-[12.5px] text-muted">Gênero desejado: {SEXO_LABEL[vaga.sexo_desejado] ?? vaga.sexo_desejado}</p>

        <p className="mt-3 whitespace-pre-line break-words text-[13px] leading-relaxed">{vaga.descricao}</p>

        {endereco ? (
          <EnderecoEvento endereco={endereco.endereco} instrucoes={endereco.endereco_instrucoes} />
        ) : (
          !souDono && (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
              <Icon name="lock" className="h-3.5 w-3.5" /> O endereço completo é liberado para o profissional escolhido.
            </p>
          )
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <CompartilharVagaButton
            vagaId={vaga.id}
            variant="secondary"
            mensagem={`Vaga de ${nomeDaVaga(vaga)} em ${vaga.cidade_nome} pra ${formatDateBR(vaga.data_evento)} - confira na GetFesta:`}
          />

          {souDono && (
            <Link href={`/painel/vagas/${vaga.id}`} className={buttonClass("secondary", "sm")}>
              Gerenciar candidatos
            </Link>
          )}

          {session?.tipo === "profissional" && vaga.status === "aberta" && (
            <>
              {candidaturaStatus === "selecionado" && <Badge tone="ok"><Icon name="party" className="h-3 w-3" /> Você foi selecionado!</Badge>}
              {candidaturaStatus === "recusado" && <Badge tone="muted">Não foi dessa vez</Badge>}
              {candidaturaStatus === "candidatado" && <Badge tone="ok">Candidatura enviada</Badge>}
              {!candidaturaStatus && <CandidatarVagaButton vagaId={vaga.id} />}
            </>
          )}
          {session?.tipo === "profissional" &&
            (candidaturaStatus === "candidatado" || candidaturaStatus === "selecionado") &&
            vaga.status !== "cancelada" && (
              <RetirarCandidaturaButton vagaId={vaga.id} selecionado={candidaturaStatus === "selecionado"} />
            )}

          {vaga.status !== "aberta" && !candidaturaStatus && <Badge tone="muted">Vaga encerrada</Badge>}

          {(!session || session.tipo === "cliente") && vaga.status === "aberta" && (
            <Link href="/entrar?tipo=profissional" className={buttonClass("primary", "sm")}>
              Sou profissional, quero me candidatar
            </Link>
          )}
        </div>
      </div>

      {/* avaliação da empresa por profissionais: só quem está logado como
          profissional vê (a empresa e o público não) */}
      {session?.tipo === "profissional" && (
        <ReputacaoEmpresa empresaId={vaga.empresa_id} empresaNome={vaga.empresa_nome_fantasia} />
      )}
    </div>
  );
}
