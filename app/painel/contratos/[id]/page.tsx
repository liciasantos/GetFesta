import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getContrato, getDadosEmpresaContrato, listEventosContrato } from "@/lib/data/contratos";
import { dataHoraBR } from "@/lib/assinatura";
import { SITE_URL } from "@/lib/site-url";
import ContratoEditor from "@/components/contratos/ContratoEditor";

export const metadata: Metadata = { title: "Editar contrato", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ContratoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const { id } = await params;

  const [contrato, empresa] = await Promise.all([getContrato(id, session.usuarioId), getDadosEmpresaContrato(session.usuarioId)]);
  if (!contrato || !empresa) notFound();
  const ROTULOS: Record<string, string> = {
    codigo_enviado: "código de confirmação enviado",
    codigo_errado: "código ou CPF incorreto",
    acesso: "abriu o contrato (código e CPF confirmados)",
    assinado: "assinou o contrato",
  };
  const eventos = (await listEventosContrato(contrato.id, session.usuarioId)).map((e) => ({
    rotulo: ROTULOS[e.tipo] ?? e.tipo,
    quando: dataHoraBR(e.criadoEm),
  }));

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Editar contrato</h1>
        <Link href="/painel/contratos" className="text-[12.5px] font-bold text-accent-dark underline">
          ← Voltar aos contratos
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted">Preencha os dados à esquerda. O contrato aparece pronto à direita e você pode editar qualquer cláusula.</p>
      <ContratoEditor
        id={contrato.id}
        categoria={contrato.categoria}
        tituloInicial={contrato.titulo}
        statusInicial={contrato.status}
        dadosIniciais={contrato.dados}
        clausulasIniciais={contrato.clausulas}
        empresa={empresa}
        hojeIso={new Date().toISOString()}
        assinadoPor={contrato.assinadoEm ? contrato.assinatura?.nome ?? "o cliente" : null}
        assinadoEmTexto={contrato.assinadoEm ? dataHoraBR(contrato.assinadoEm) : null}
        eventos={eventos}
        linkInicial={contrato.tokenAssinatura && !contrato.assinadoEm ? `${SITE_URL}/assinar/${contrato.tokenAssinatura}` : null}
      />
    </div>
  );
}
