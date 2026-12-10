import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getContrato, getDadosEmpresaContrato } from "@/lib/data/contratos";
import { gerarContratoPdf } from "@/lib/contrato-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function nomeArquivo(titulo: string, cliente: string) {
  const base = `${titulo} ${cliente}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 70);
  return `${base || "contrato"}.pdf`;
}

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
    hoje: new Date(),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nomeArquivo(contrato.titulo, contrato.dados.clienteNome)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
