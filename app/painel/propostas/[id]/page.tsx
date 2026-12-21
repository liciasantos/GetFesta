import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getDadosEmpresaContrato } from "@/lib/data/contratos";
import { getLinkProposta, getProposta } from "@/lib/data/propostas";
import PropostaEditor from "@/components/propostas/PropostaEditor";

export const metadata: Metadata = { title: "Editar proposta", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PropostaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const { id } = await params;

  const [proposta, empresa, link] = await Promise.all([
    getProposta(id, session.usuarioId),
    getDadosEmpresaContrato(session.usuarioId),
    getLinkProposta(id, session.usuarioId),
  ]);
  if (!proposta || !empresa) notFound();

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Editar proposta</h1>
        <Link href="/painel/propostas" className="text-[12.5px] font-bold text-accent-dark underline">
          ← Voltar às propostas
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted">Preencha os dados à esquerda. A proposta aparece pronta à direita e você pode editar qualquer texto.</p>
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
      />
    </div>
  );
}
