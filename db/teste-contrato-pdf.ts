/**
 * Gera um PDF de contrato do banco local e confere o básico (arquivo válido, nº de páginas).
 *   npx tsx db/teste-contrato-pdf.ts
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { pool, queryOne } from "../lib/db";
import { getContrato, getDadosEmpresaContrato } from "../lib/data/contratos";
import { gerarContratoPdf } from "../lib/contrato-pdf";

async function main() {
  const c = await queryOne<{ id: string; empresa_id: string }>(`SELECT id, empresa_id FROM contratos ORDER BY atualizado_em DESC LIMIT 1`);
  if (!c) throw new Error("Nenhum contrato local para testar");
  const [contrato, empresa] = await Promise.all([getContrato(c.id, c.empresa_id), getDadosEmpresaContrato(c.empresa_id)]);
  if (!contrato || !empresa) throw new Error("Contrato/empresa não encontrados");
  empresa.instagram = empresa.instagram || "@casadefestaslua";
  empresa.site = empresa.site || "www.casadefestaslua.com.br";
  empresa.telefone = empresa.telefone || "(21) 99999-0000";
  const pdf = await gerarContratoPdf({ empresa, dados: contrato.dados, clausulas: contrato.clausulas, categoria: contrato.categoria, hoje: new Date() });
  const saida = process.argv[2] ?? "contrato-teste.pdf";
  writeFileSync(saida, pdf);
  const paginas = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  console.log(`PDF ok: ${Math.round(pdf.length / 1024)} KB, ${paginas} página(s), ${contrato.clausulas.length} cláusulas -> ${saida}`);
}

main()
  .catch((e) => {
    console.error("FALHOU:", e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
