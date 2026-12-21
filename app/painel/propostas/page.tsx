import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { criarProposta, excluirProposta } from "@/lib/actions/propostas";
import { getDadosEmpresaContrato, getSlugsCategoriasEmpresa } from "@/lib/data/contratos";
import { getUsoPropostas, listPropostas } from "@/lib/data/propostas";
import { dataBR, modelosParaEmpresa, moeda } from "@/lib/contratos";
import { CATEGORIAS_PROPOSTA, STATUS_PROPOSTA } from "@/lib/propostas";
import { Badge } from "@/components/ui";
import DadosEmpresaForm from "@/components/contratos/DadosEmpresaForm";
import GradeModelos from "@/components/contratos/GradeModelos";

export const metadata: Metadata = { title: "Propostas", robots: { index: false } };
export const dynamic = "force-dynamic";

const TOM_STATUS = { rascunho: "muted", enviada: "warn", aceita: "ok", recusada: "muted" } as const;

export default async function PropostasPage({ searchParams }: { searchParams: Promise<{ limite?: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const sp = await searchParams;

  const [empresa, propostas, uso, slugsCategorias] = await Promise.all([
    getDadosEmpresaContrato(session.usuarioId),
    listPropostas(session.usuarioId),
    getUsoPropostas(session.usuarioId),
    getSlugsCategoriasEmpresa(session.usuarioId),
  ]);
  const sugeridos = modelosParaEmpresa(slugsCategorias);
  if (!empresa) redirect("/painel");

  const noLimite = uso.limite !== null && uso.usados >= uso.limite;
  const dadosCompletos = !!empresa.pagamentoInfo;

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-extrabold">Propostas</h1>
      <p className="mt-1 text-sm text-muted">Monte o orçamento do seu cliente com a sua logo, edite o que quiser e envie em PDF pelo WhatsApp.</p>
      <p className="mt-2 text-[13px] text-muted">
        Quando o cliente aceitar, faça o contrato em{" "}
        <Link href="/painel/contratos" className="font-bold text-accent-dark underline">
          Contratos
        </Link>
        .
      </p>

      {(sp.limite || noLimite) && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger-dark">
          Você já usou as {uso.limite} propostas do mês no plano {uso.plano}. Planos pagos têm propostas ilimitadas.{" "}
          <Link href="/painel" className="font-bold underline">
            Ver planos
          </Link>
        </div>
      )}

      <details className="mt-6 rounded-xl border border-border bg-surface p-4" open={!dadosCompletos}>
        <summary className="cursor-pointer text-[14px] font-extrabold">
          Dados da empresa (logo, contatos e dados de pagamento) {dadosCompletos ? "" : "- preencha uma vez"}
        </summary>
        <p className="mt-2 text-[12.5px] text-muted">São os mesmos dados dos contratos: preenchendo aqui, valem para os dois.</p>
        <div className="mt-3">
          <DadosEmpresaForm dados={empresa} />
        </div>
      </details>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-extrabold">Escolha um modelo para começar</h2>
        {uso.limite !== null && (
          <span className="text-[12.5px] font-semibold text-muted">
            {uso.usados} de {uso.limite} propostas usadas este mês
          </span>
        )}
      </div>

      <GradeModelos action={criarProposta} info={CATEGORIAS_PROPOSTA} destaque={sugeridos.destaque} outros={sugeridos.outros} noLimite={noLimite} />

      <h2 className="mt-10 text-[16px] font-extrabold">Suas propostas</h2>
      {propostas.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted">Nenhuma proposta ainda. Escolha um modelo acima para começar.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {propostas.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Link href={`/painel/propostas/${p.id}`} className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[14px] font-bold hover:underline">{p.clienteNome ? `${p.clienteNome} · ${p.titulo}` : p.titulo}</p>
                <p className="text-[12.5px] text-muted">
                  {CATEGORIAS_PROPOSTA[p.categoria]?.nome}
                  {p.dataEvento ? ` · ${dataBR(p.dataEvento)}` : ""}
                  {p.total !== null ? ` · ${moeda(p.total)}` : ""}
                </p>
              </Link>
              <Badge tone={TOM_STATUS[p.status]}>{STATUS_PROPOSTA[p.status]}</Badge>
              <form action={excluirProposta}>
                <input type="hidden" name="id" value={p.id} />
                <button className="text-[12.5px] font-semibold text-muted underline hover:text-danger-dark">Excluir</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
