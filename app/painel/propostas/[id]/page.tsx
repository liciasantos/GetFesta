import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getDadosEmpresaContrato } from "@/lib/data/contratos";
import { getLinkProposta, getProposta } from "@/lib/data/propostas";
import PropostaEditor from "@/components/propostas/PropostaEditor";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import { listCatalogo } from "@/lib/data/catalogo";

export const metadata: Metadata = { title: "Editar proposta", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PropostaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doPedido?: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const { id } = await params;
  const doPedido = (await searchParams).doPedido === "1";

  const [proposta, empresa, link] = await Promise.all([
    getProposta(id, session.usuarioId),
    getDadosEmpresaContrato(session.usuarioId),
    getLinkProposta(id, session.usuarioId),
  ]);
  if (!proposta || !empresa) notFound();
  const catalogoLiberado = await empresaTemPlanoPago(session.usuarioId);
  const catalogo = catalogoLiberado ? await listCatalogo(session.usuarioId) : [];

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Editar proposta</h1>
        <Link href="/painel/propostas" className="text-[12.5px] font-bold text-accent-dark underline">
          ← Voltar às propostas
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted">Preencha os dados à esquerda. A proposta aparece pronta à direita e você pode editar qualquer texto.</p>
      {doPedido && (
        <section aria-label="Proposta criada a partir do pedido" className="mb-5 rounded-2xl border border-accent-soft-2 bg-accent-soft/50 p-4">
          <p className="text-[14px] font-extrabold text-accent-dark">✨ Criamos esta proposta a partir do pedido do cliente</p>
          <div className="mt-2 grid gap-3 text-[13px] sm:grid-cols-2">
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-wide text-ok">✓ Já veio</p>
              <p className="mt-1">A data, o local e o que o cliente pediu (na seção &quot;O que você pediu&quot;). {proposta.dados.clienteNome ? "O contato dele também, porque já foi liberado para você." : ""}</p>
            </div>
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-wide text-note-text">✏️ Falta você</p>
              <p className="mt-1">Ajustar os itens e os valores, e conferir os textos. {proposta.dados.clienteNome ? "" : "O WhatsApp do cliente aparece aqui depois que ele liberar o contato."}</p>
            </div>
          </div>
        </section>
      )}
      <PropostaEditor
        id={proposta.id}
        categoria={proposta.categoria}
        tituloInicial={proposta.titulo}
        statusInicial={proposta.status}
        dadosIniciais={proposta.dados}
        itensIniciais={proposta.itens}
        secoesIniciais={proposta.secoes}
        empresa={empresa}
        hojeIso={new Date().toISOString()}
        link={link}
        catalogo={catalogo}
        catalogoLiberado={catalogoLiberado}
      />
    </div>
  );
}
