import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getPermissaoImportarContrato } from "@/lib/data/contratos";
import { DADOS_VAZIOS } from "@/lib/contratos";
import { separarEmClausulas } from "@/lib/contrato-importar";
import { TAMANHO_MAXIMO_IMPORTACAO, lerTextoDoArquivo } from "@/lib/contrato-ler-arquivo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Empresa (Light/Completo) envia um contrato em Word ou PDF: viramos um rascunho
 * editável, com as cláusulas separadas, para ela revisar. O arquivo não é guardado. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") return NextResponse.json({ error: "Entre na sua conta de empresa." }, { status: 401 });

  const permissao = await getPermissaoImportarContrato(session.usuarioId);
  if (!permissao.permitido) {
    return NextResponse.json({ error: "Importar contrato está disponível nos planos Light e Completo, com assinatura ativa." }, { status: 403 });
  }

  let arquivo: File | null = null;
  try {
    const f = (await req.formData()).get("arquivo");
    arquivo = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Não foi possível ler o envio. Tente de novo." }, { status: 400 });
  }
  if (!arquivo || arquivo.size === 0) return NextResponse.json({ error: "Escolha um arquivo Word (.docx) ou PDF." }, { status: 400 });
  if (arquivo.size > TAMANHO_MAXIMO_IMPORTACAO) return NextResponse.json({ error: "O arquivo passa de 4 MB. Envie uma versão menor." }, { status: 413 });

  const lido = await lerTextoDoArquivo(Buffer.from(await arquivo.arrayBuffer()), arquivo.name);
  if ("erro" in lido) return NextResponse.json({ error: lido.erro }, { status: 422 });

  const separado = separarEmClausulas(lido.texto);
  if ("erro" in separado) return NextResponse.json({ error: separado.erro }, { status: 422 });

  const base = arquivo.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 140) || "contrato";
  const novo = await queryOne<{ id: string }>(
    `INSERT INTO contratos (empresa_id, titulo, categoria, dados, clausulas) VALUES ($1,$2,'generico',$3,$4) RETURNING id`,
    [session.usuarioId, `Importado - ${base}`, JSON.stringify(DADOS_VAZIOS), JSON.stringify(separado.clausulas)]
  );
  return NextResponse.json({ id: novo!.id, clausulas: separado.clausulas.length, reconhecidas: separado.reconhecidas });
}
