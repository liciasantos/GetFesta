import { query } from "@/lib/db";
import { lerValor, type DadosContrato } from "@/lib/contratos";

export type Situacao = "atrasado" | "a_vencer" | "sem_data" | "recebido";

export type Parcela = {
  contratoId: string;
  cliente: string;
  dataEvento: string; // AAAA-MM-DD ou ""
  tipo: "sinal" | "restante";
  rotulo: string;
  valor: number;
  vencimento: string | null; // AAAA-MM-DD
  recebidoEm: string | null; // AAAA-MM-DD
  situacao: Situacao;
};

export type ResumoRecebimentos = {
  atrasado: number;
  proximos30: number;
  semData: number;
  recebidoNoMes: number;
  parcelas: Parcela[];
};

const hojeBrasilia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Parcelas de cada contrato enviado ou assinado: sinal e restante (ou valor total, se não houver sinal). */
export async function getRecebimentos(empresaId: string): Promise<ResumoRecebimentos> {
  const rows = await query<{
    id: string;
    dados: Partial<DadosContrato>;
    sinal_recebido: string | null;
    restante_recebido: string | null;
  }>(
    `SELECT id, dados,
            to_char(sinal_recebido_em AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS sinal_recebido,
            to_char(restante_recebido_em AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS restante_recebido
       FROM contratos WHERE empresa_id = $1 AND status IN ('enviado', 'assinado') ORDER BY atualizado_em DESC LIMIT 300`,
    [empresaId]
  );
  const hoje = hojeBrasilia();
  const em30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const mes = hoje.slice(0, 7);
  const parcelas: Parcela[] = [];

  const situacao = (venc: string | null, recebido: string | null): Situacao => {
    if (recebido) return "recebido";
    if (!venc) return "sem_data";
    return venc < hoje ? "atrasado" : "a_vencer";
  };

  for (const r of rows) {
    const d = r.dados ?? {};
    const total = lerValor(d.valorTotal ?? "");
    if (!total || total <= 0) continue;
    const sinal = lerValor(d.sinal ?? "") ?? 0;
    const cliente = (d.clienteNome ?? "").trim() || "Cliente sem nome";
    const base = { contratoId: r.id, cliente, dataEvento: d.dataEvento ?? "" };
    if (sinal > 0 && sinal < total) {
      const vS = d.sinalPrazo || null;
      const vR = d.restantePrazo || null;
      parcelas.push({ ...base, tipo: "sinal", rotulo: "Sinal", valor: sinal, vencimento: vS, recebidoEm: r.sinal_recebido, situacao: situacao(vS, r.sinal_recebido) });
      parcelas.push({ ...base, tipo: "restante", rotulo: "Restante", valor: Math.round((total - sinal) * 100) / 100, vencimento: vR, recebidoEm: r.restante_recebido, situacao: situacao(vR, r.restante_recebido) });
    } else {
      const v = d.restantePrazo || d.sinalPrazo || null;
      parcelas.push({ ...base, tipo: "restante", rotulo: "Valor total", valor: total, vencimento: v, recebidoEm: r.restante_recebido, situacao: situacao(v, r.restante_recebido) });
    }
  }

  const soma = (f: (p: Parcela) => boolean) => Math.round(parcelas.filter(f).reduce((s, p) => s + p.valor, 0) * 100) / 100;
  parcelas.sort((a, b) => (a.vencimento ?? "9999").localeCompare(b.vencimento ?? "9999"));
  return {
    atrasado: soma((p) => p.situacao === "atrasado"),
    proximos30: soma((p) => p.situacao === "a_vencer" && (p.vencimento ?? "") <= em30),
    semData: soma((p) => p.situacao === "sem_data"),
    recebidoNoMes: soma((p) => !!p.recebidoEm && p.recebidoEm.startsWith(mes)),
    parcelas,
  };
}
