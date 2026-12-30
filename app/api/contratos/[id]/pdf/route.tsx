import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getContrato, getDadosEmpresaContrato } from "@/lib/data/contratos";
import { gerarContratoPdf } from "@/lib/contrato-pdf";
import { nomeArquivoContrato } from "@/lib/contrato-arquivo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Baixa o contrato em PDF. Só a empresa dona do contrato consegue. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return new Response("Não autorizado", { status: 401 });
  const { id } = await params;

  const [contrato, empresa] = await Promise.all([getContrato(id, session.usuarioId), getDadosEmpresaContrato(session.usuarioId)]);
  if (!contrato || !empresa) return new Response("Contrato não encontrado", { status: 404 });

  const pdf = await gerarContratoPdf({
    empresa,
    dados: contrato.dados,
    clausulas: contrato.clausulas,
    categoria: contrato.categoria,
    hoje: contrato.assinadoEm ?? new Date(),
    assinatura: contrato.assinatura && contrato.assinadoEm ? { ...contrato.assinatura, assinadoEm: contrato.assinadoEm } : null,
    aceiteEmpresa: contrato.aceiteEmpresa,
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nomeArquivoContrato(contrato.titulo, contrato.dados.clienteNome)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
