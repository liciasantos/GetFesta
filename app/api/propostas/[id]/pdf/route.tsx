import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getDadosEmpresaContrato } from "@/lib/data/contratos";
import { getProposta } from "@/lib/data/propostas";
import { gerarPropostaPdf } from "@/lib/proposta-pdf";
import { nomeArquivoContrato } from "@/lib/contrato-arquivo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Baixa a proposta em PDF. Só a empresa dona da proposta consegue. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return new Response("Não autorizado", { status: 401 });
  const { id } = await params;

  const [proposta, empresa] = await Promise.all([getProposta(id, session.usuarioId), getDadosEmpresaContrato(session.usuarioId)]);
  if (!proposta || !empresa) return new Response("Proposta não encontrada", { status: 404 });

  const pdf = await gerarPropostaPdf({
    empresa,
    categoria: proposta.categoria,
    dados: proposta.dados,
    itens: proposta.itens,
    secoes: proposta.secoes,
    hoje: new Date(),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nomeArquivoContrato(proposta.titulo, proposta.dados.clienteNome).replace(/\.pdf$/, "")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
