import { NextRequest } from "next/server";
import { getContratoPorToken } from "@/lib/data/contratos";
import { gerarContratoPdf } from "@/lib/contrato-pdf";
import { temSessaoAssinatura } from "@/lib/assinatura-sessao";
import { nomeArquivoContrato } from "@/lib/contrato-arquivo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PDF do contrato para quem tem o link de assinatura (o cliente). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const achado = await getContratoPorToken(token);
  if (!achado) return new Response("Contrato não encontrado", { status: 404 });
  const { contrato, empresa } = achado;
  if (!(await temSessaoAssinatura(contrato.id))) return new Response("Confirme o código para acessar o contrato", { status: 401 });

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
