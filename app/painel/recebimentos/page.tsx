import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getRecebimentos, type Parcela } from "@/lib/data/recebimentos";
import { marcarRecebimento } from "@/lib/actions/recebimentos";
import { dataBR, moeda } from "@/lib/contratos";
import BotaoEnviar from "@/components/BotaoEnviar";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Recebimentos", robots: { index: false } };
export const dynamic = "force-dynamic";

function Cartao({ titulo, valor, tom, dica }: { titulo: string; valor: number; tom: "perigo" | "ok" | "neutro"; dica: string }) {
  const cor = tom === "perigo" ? "border-danger/40 bg-danger-soft text-danger-dark" : tom === "ok" ? "border-ok bg-ok-soft text-ok" : "border-border bg-surface text-text";
  return (
    <div className={`rounded-xl border p-4 ${cor}`}>
      <p className="text-[11.5px] font-bold uppercase tracking-wide opacity-80">{titulo}</p>
      <p className="mt-1 font-display text-[22px] font-extrabold leading-none">{moeda(valor)}</p>
      <p className="mt-1.5 text-[11.5px] opacity-80">{dica}</p>
    </div>
  );
}

function Linha({ p }: { p: Parcela }) {
  const evento = p.dataEvento ? ` · festa em ${dataBR(p.dataEvento)}` : "";
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 basis-56">
        <Link href={`/painel/contratos/${p.contratoId}`} className="text-[14px] font-bold hover:underline">
          {p.cliente}
        </Link>
        <p className="text-[12.5px] text-muted">
          {p.rotulo}
          {evento}
          {p.recebidoEm ? ` · recebido em ${dataBR(p.recebidoEm)}` : p.vencimento ? ` · vence em ${dataBR(p.vencimento)}` : " · sem data de vencimento"}
        </p>
      </div>
      <span className={`font-display text-[16px] font-extrabold ${p.situacao === "atrasado" ? "text-danger-dark" : ""}`}>{moeda(p.valor)}</span>
      <form action={marcarRecebimento}>
        <input type="hidden" name="contratoId" value={p.contratoId} />
        <input type="hidden" name="tipo" value={p.tipo} />
        <input type="hidden" name="recebido" value={p.recebidoEm ? "0" : "1"} />
        <BotaoEnviar carregando="..." className={p.recebidoEm ? "text-[12.5px] font-semibold text-muted underline" : buttonClass("primary", "sm")}>
          {p.recebidoEm ? "Desfazer" : "✓ Marcar como recebido"}
        </BotaoEnviar>
      </form>
    </li>
  );
}

function Secao({ titulo, aviso, itens }: { titulo: string; aviso?: string; itens: Parcela[] }) {
  if (itens.length === 0) return null;
  return (
    <section className="mt-6" aria-label={titulo}>
      <h2 className="text-[13px] font-extrabold uppercase tracking-wide text-muted-2">{titulo}</h2>
      {aviso && <p className="mt-0.5 text-[12.5px] text-muted">{aviso}</p>}
      <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {itens.map((p) => (
          <Linha key={`${p.contratoId}-${p.tipo}`} p={p} />
        ))}
      </ul>
    </section>
  );
}

export default async function RecebimentosPage() {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const r = await getRecebimentos(session.usuarioId);
  const por = (s: Parcela["situacao"]) => r.parcelas.filter((p) => p.situacao === s);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-extrabold">Recebimentos</h1>
      <p className="mt-1 text-sm text-muted">O que cada cliente já pagou e o que ainda falta, calculado a partir do sinal, do restante e dos prazos dos seus contratos.</p>

      {r.parcelas.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-[15px] font-bold">Nenhum valor a receber por enquanto</p>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">
            Quando você enviar um contrato com o <b>valor total</b>, o <b>sinal</b> e os <b>prazos</b> preenchidos, as parcelas aparecem aqui para você marcar quando receber.
          </p>
          <Link href="/painel/contratos" className="mt-3 inline-block text-[13px] font-bold text-accent-dark underline">
            Ir para meus contratos →
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cartao titulo="Atrasado" valor={r.atrasado} tom={r.atrasado > 0 ? "perigo" : "neutro"} dica="Venceu e ainda não foi marcado como recebido" />
            <Cartao titulo="A receber em 30 dias" valor={r.proximos30} tom="neutro" dica="Vence nos próximos 30 dias" />
            <Cartao titulo="Sem data" valor={r.semData} tom="neutro" dica="Preencha o prazo no contrato" />
            <Cartao titulo="Recebido no mês" valor={r.recebidoNoMes} tom="ok" dica="Marcado como recebido neste mês" />
          </div>

          <Secao titulo="Atrasados" aviso="Vale cobrar o cliente hoje." itens={por("atrasado")} />
          <Secao titulo="A receber" itens={por("a_vencer")} />
          <Secao titulo="Sem data de vencimento" aviso="Abra o contrato e preencha o prazo para acompanhar." itens={por("sem_data")} />
          <Secao titulo="Já recebidos" itens={por("recebido")} />
        </>
      )}
      <p className="mt-6 text-[12px] text-muted">Só contratos já enviados ou assinados entram aqui. Rascunhos não contam.</p>
    </div>
  );
}
