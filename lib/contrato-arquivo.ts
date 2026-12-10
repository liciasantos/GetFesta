export function nomeArquivoContrato(titulo: string, cliente: string) {
  const base = `${titulo} ${cliente}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 70);
  return `${base || "contrato"}.pdf`;
}
