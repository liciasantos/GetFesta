import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getCadastrosPorDia,
  getContagemPerfisComVariacao,
  getFaturamentoPorMes,
  getFluxoCaixaResumoComVariacao,
  getMetricasProdutosAdmin,
} from "@/lib/data/admin";
import { formatCurrencyBRL } from "@/lib/format";
import BarChart from "@/components/admin/BarChart";
import { resumoFeedbacks } from "@/lib/data/feedback";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const [contagem, financeiro, cadastrosPorDia, faturamentoPorMes, feedbacks, produtos] = await Promise.all([
    getContagemPerfisComVariacao(),
    getFluxoCaixaResumoComVariacao(),
    getCadastrosPorDia(14),
    getFaturamentoPorMes(6),
    resumoFeedbacks(),
    getMetricasProdutosAdmin(),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-xl font-extrabold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">Visão geral — as 14 seções do admin agora ficam na sidebar ao lado.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi value={contagem.clientes.total} label="Clientes" variacaoPct={contagem.clientes.variacaoPct} />
        <Kpi value={contagem.empresas.total} label="Empresas" variacaoPct={contagem.empresas.variacaoPct} />
        <Kpi value={contagem.profissionais.total} label="Profissionais" variacaoPct={contagem.profissionais.variacaoPct} />
        <Kpi
          value={formatCurrencyBRL(financeiro.totalMes)}
          label="Faturamento/mês"
          variacaoPct={financeiro.variacaoPct}
          destaque
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-muted-2">Novos cadastros (14 dias)</h2>
          <div className="mt-4">
            <BarChart pontos={cadastrosPorDia} />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-muted-2">Faturamento (6 meses)</h2>
          <div className="mt-4">
            <BarChart pontos={faturamentoPorMes} formatValue={formatCurrencyBRL} />
          </div>
        </div>
      </div>

      <h2 className="mb-2 mt-8 text-[13px] font-bold uppercase tracking-wide text-muted-2">Atalhos rápidos</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link href="/admin/feedbacks?status=novo" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-[14px] font-bold">
            Feedbacks dos usuários
            {feedbacks.novos > 0 && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">{feedbacks.novos} novo{feedbacks.novos > 1 ? "s" : ""}</span>
            )}
          </div>
          <p className="mt-1 text-[12.5px] text-muted">
            Sugestões, problemas e elogios{feedbacks.media30 ? ` · nota média ${feedbacks.media30} ★ nos últimos 30 dias` : ""}.
          </p>
        </Link>
        <Link href="/admin/pedidos" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="text-[14px] font-bold">Moderação de pedidos</div>
          <p className="mt-1 text-[12.5px] text-muted">Ocultar ou remover um pedido de cliente.</p>
        </Link>
        <Link href="/admin/pagamentos" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="text-[14px] font-bold">Pagamentos das empresas</div>
          <p className="mt-1 text-[12.5px] text-muted">
            Quem pagou, quem está atrasado, trocar plano manualmente, status do Mercado Pago.
          </p>
        </Link>
        <Link href="/admin/produtos-afiliados" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="text-[14px] font-bold">Produtos para sua festa</div>
          <p className="mt-1 text-[12.5px] text-muted">
            Cadastrar e gerenciar fantasias e acessórios afiliados do Mercado Livre.
          </p>
          <p className="mt-2 text-[12.5px] font-bold text-accent-dark">
            {produtos.resumo.cliques30.toLocaleString("pt-BR")} {produtos.resumo.cliques30 === 1 ? "clique" : "cliques"} nos últimos
            30 dias · {produtos.resumo.cliquesHoje} hoje
          </p>
        </Link>
        <Link href="/admin/permutas" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="text-[14px] font-bold">Permuta B2B</div>
          <p className="mt-1 text-[12.5px] text-muted">
            Acordos de troca entre empresas, disputas, níveis de confiança e todas as regras da rede.
          </p>
        </Link>
        <Link href="/admin/empresas" className="card-hover rounded-xl border border-border bg-surface p-5">
          <div className="text-[14px] font-bold">Empresas cadastradas</div>
          <p className="mt-1 text-[12.5px] text-muted">Dar selo de verificado, aprovar pra destaque, ou remover uma conta.</p>
        </Link>
      </div>
    </div>
  );
}

function Kpi({
  value,
  label,
  variacaoPct,
  destaque = false,
}: {
  value: string | number;
  label: string;
  variacaoPct: number | null;
  destaque?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-3.5 ${destaque ? "border-accent bg-accent-soft" : "border-border bg-surface"}`}>
      <div className={`font-display text-xl font-extrabold ${destaque ? "text-accent-dark" : ""}`}>{value}</div>
      <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-2">{label}</div>
      {variacaoPct !== null && (
        <div className={`mt-1 text-[10.5px] font-bold ${variacaoPct >= 0 ? "text-ok" : "text-danger-dark"}`}>
          {variacaoPct >= 0 ? "↑" : "↓"} {Math.abs(variacaoPct)}% nos últimos 7 dias
        </div>
      )}
    </div>
  );
}
