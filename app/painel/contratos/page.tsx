import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { criarContrato, excluirContrato, excluirModelo } from "@/lib/actions/contratos";
import { getDadosEmpresaContrato, getUsoContratos, listContratos, listModelosSalvos } from "@/lib/data/contratos";
import { CATEGORIAS_CONTRATO, STATUS_CONTRATO, dataBR, lerValor, moeda, type CategoriaContrato } from "@/lib/contratos";
import { Badge, buttonClass } from "@/components/ui";
import DadosEmpresaForm from "@/components/contratos/DadosEmpresaForm";

export const metadata: Metadata = { title: "Contratos", robots: { index: false } };
export const dynamic = "force-dynamic";

const TOM_STATUS = { rascunho: "muted", enviado: "warn", assinado: "ok" } as const;

export default async function ContratosPage({ searchParams }: { searchParams: Promise<{ limite?: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const sp = await searchParams;

  const [empresa, contratos, modelos, uso] = await Promise.all([
    getDadosEmpresaContrato(session.usuarioId),
    listContratos(session.usuarioId),
    listModelosSalvos(session.usuarioId),
    getUsoContratos(session.usuarioId),
  ]);
  if (!empresa) redirect("/painel");

  const noLimite = uso.limite !== null && uso.usados >= uso.limite;
  const dadosCompletos = !!(empresa.endereco && empresa.pagamentoInfo && empresa.foro);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-extrabold">Contratos</h1>
      <p className="mt-1 text-sm text-muted">Monte o contrato com a sua logo em poucos minutos e edite qualquer texto.</p>
      <p className="mt-2 text-[13px] text-muted">
        Ainda está negociando? Envie antes uma{" "}
        <Link href="/painel/propostas" className="font-bold text-accent-dark underline">
          proposta
        </Link>
        .
      </p>

      <p className="mt-4 rounded-lg border border-note-border bg-note-bg px-4 py-3 text-[13px] leading-relaxed text-note-text">
        Os modelos são sugestões de referência e não substituem um advogado. A GetFesta não é parte dos contratos feitos entre você e seus clientes.
      </p>

      {(sp.limite || noLimite) && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger-dark">
          Você já usou os {uso.limite} contratos do mês no plano {uso.plano}. Planos pagos têm contratos ilimitados.{" "}
          <Link href="/painel" className="font-bold underline">
            Ver planos
          </Link>
        </div>
      )}

      <details className="mt-6 rounded-xl border border-border bg-surface p-4" open={!dadosCompletos}>
        <summary className="cursor-pointer text-[14px] font-extrabold">
          Dados da empresa para os contratos {dadosCompletos ? "" : "(preencha uma vez)"}
        </summary>
        <div className="mt-3">
          <DadosEmpresaForm dados={empresa} />
        </div>
      </details>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-extrabold">Escolha um modelo para começar</h2>
        {uso.limite !== null && (
          <span className="text-[12.5px] font-semibold text-muted">
            {uso.usados} de {uso.limite} contratos usados este mês
          </span>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modelos.map((m) => (
          <div key={m.id} className="flex flex-col gap-2 rounded-xl border-2 border-accent-strong bg-surface p-4">
            <span className="text-[11px] font-extrabold text-accent-dark">MEU MODELO</span>
            <h3 className="text-[15px] font-extrabold leading-tight">{m.nome}</h3>
            <p className="text-[12.5px] text-muted">{CATEGORIAS_CONTRATO[m.categoria as CategoriaContrato]?.nome}</p>
            <div className="mt-auto flex items-center gap-2 pt-1">
              <form action={criarContrato}>
                <input type="hidden" name="modelo" value={`meu:${m.id}`} />
                <button disabled={noLimite} className={buttonClass("primary", "sm")}>
                  Usar
                </button>
              </form>
              <form action={excluirModelo}>
                <input type="hidden" name="id" value={m.id} />
                <button className="text-[12.5px] font-semibold text-muted underline hover:text-danger-dark">Excluir</button>
              </form>
            </div>
          </div>
        ))}
        {(Object.keys(CATEGORIAS_CONTRATO) as CategoriaContrato[]).map((k) => (
          <form key={k} action={criarContrato} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
            <input type="hidden" name="modelo" value={k} />
            <h3 className="text-[15px] font-extrabold leading-tight">{CATEGORIAS_CONTRATO[k].nome}</h3>
            <p className="text-[12.5px] text-muted">{CATEGORIAS_CONTRATO[k].resumo}</p>
            <button disabled={noLimite} className={`${buttonClass("secondary", "sm")} mt-auto self-start`}>
              Usar este modelo
            </button>
          </form>
        ))}
      </div>

      <h2 className="mt-10 text-[16px] font-extrabold">Seus contratos</h2>
      {contratos.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted">Nenhum contrato ainda. Escolha um modelo acima para começar.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {contratos.map((c) => {
            const valor = lerValor(c.valorTotal);
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Link href={`/painel/contratos/${c.id}`} className="min-w-0 flex-1 basis-56">
                  <p className="truncate text-[14px] font-bold hover:underline">{c.clienteNome ? `${c.clienteNome} · ${c.titulo}` : c.titulo}</p>
                  <p className="text-[12.5px] text-muted">
                    {CATEGORIAS_CONTRATO[c.categoria]?.nome}
                    {c.dataEvento ? ` · ${dataBR(c.dataEvento)}` : ""}
                    {valor !== null ? ` · ${moeda(valor)}` : ""}
                  </p>
                </Link>
                <Badge tone={TOM_STATUS[c.status]}>{STATUS_CONTRATO[c.status]}</Badge>
                <form action={excluirContrato}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-[12.5px] font-semibold text-muted underline hover:text-danger-dark">Excluir</button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
