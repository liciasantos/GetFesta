import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const TAMANHO_MAXIMO_IMPORTACAO = 4 * 1024 * 1024; // 4 MB (a Vercel aceita até 4,5 MB por requisição)

/** Extrai o texto de um contrato em Word (.docx) ou PDF com texto. Nada é gravado: o arquivo só passa pela memória. */
export async function lerTextoDoArquivo(arquivo: Buffer, nome: string): Promise<{ texto: string } | { erro: string }> {
  const ehPdf = arquivo.subarray(0, 4).toString("latin1") === "%PDF";
  const ehZip = arquivo.subarray(0, 2).toString("latin1") === "PK";
  try {
    if (ehPdf) {
      const pdf = await getDocumentProxy(new Uint8Array(arquivo));
      const { text } = await extractText(pdf, { mergePages: true });
      return { texto: Array.isArray(text) ? text.join("\n") : text };
    }
    if (ehZip && /\.docx$/i.test(nome)) {
      const r = await mammoth.extractRawText({ buffer: arquivo });
      return { texto: r.value };
    }
  } catch {
    return { erro: "Não conseguimos abrir esse arquivo. Ele pode estar protegido por senha ou corrompido. Tente salvar de novo em Word (.docx) ou PDF." };
  }
  if (/\.doc$/i.test(nome)) return { erro: "O formato .doc (Word antigo) não é aceito. Abra no Word e use Salvar como → Documento do Word (.docx)." };
  return { erro: "Envie um arquivo Word (.docx) ou PDF." };
}
