import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getVagaParaAvaliar } from "@/lib/data/avaliacoes-empresa";
import { formatDateBR } from "@/lib/format";
import { nomeDaVaga } from "@/lib/vaga";
import { buttonClass } from "@/components/ui";
import AvaliarEmpresaForm from "@/components/avaliacao-empresa/AvaliarEmpresaForm";

export const dynamic = "force-dynamic";

function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default async function AvaliarEmpresaPage({ params }: { params: Promise<{ vagaId: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "profissional") redirect("/entrar?tipo=profissional");

  const { vagaId } = await params;
  const vaga = await getVagaParaAvaliar(vagaId, session.usuarioId);
  if (!vaga) notFound();

  return (
    <div className="mx-auto max-w-xl px-5 py-8 sm:px-6">
      <Link href="/perfil-profissional" className="text-[12.5px] font-bold text-accent-dark underline">
        ← Voltar ao painel
      </Link>
      <h1 className="mt-3 font-display text-[22px] font-extrabold">Avaliar a empresa</h1>

      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-alt font-display text-[15px] font-extrabold text-muted">
          {iniciais(vaga.empresa_nome)}
        </span>
        <div className="min-w-0">
          <div className="truncate text-[15px] font-bold">{vaga.empresa_nome}</div>
          <div className="text-[12.5px] text-muted">
            {nomeDaVaga(vaga)} · {formatDateBR(vaga.data_evento)}
          </div>
        </div>
      </div>

      <div className="mt-5">
        {!vaga.elegivel && !vaga.ja_avaliou ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center">
            <p className="text-[14px] text-muted">
              Esta vaga não pode mais ser avaliada. A avaliação fica aberta do dia seguinte ao evento até 30 dias depois.
            </p>
            <Link href="/perfil-profissional" className={`${buttonClass("secondary")} mt-4`}>
              Voltar ao painel
            </Link>
          </div>
        ) : (
          <AvaliarEmpresaForm vagaId={vaga.vaga_id} empresaNome={vaga.empresa_nome} jaAvaliou={vaga.ja_avaliou} />
        )}
      </div>
    </div>
  );
}
