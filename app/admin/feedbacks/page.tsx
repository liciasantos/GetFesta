import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listFeedbacksAdmin, resumoFeedbacks } from "@/lib/data/feedback";
import { CONTEXTOS_FEEDBACK, STATUS_FEEDBACK, TIPOS_FEEDBACK, type ContextoFeedback } from "@/lib/feedback";
import FeedbackAdminItem from "@/components/admin/FeedbackAdminItem";

export const dynamic = "force-dynamic";

type Filtros = { status?: string; tipo?: string; perfil?: string };

const PERFIS = { cliente: "Clientes", empresa: "Empresas", profissional: "Profissionais" };

function Chips({
  rotulo,
  campo,
  opcoes,
  filtros,
}: {
  rotulo: string;
  campo: keyof Filtros;
  opcoes: Record<string, string>;
  filtros: Filtros;
}) {
  const href = (valor?: string) => {
    const p = new URLSearchParams();
    const novo = { ...filtros, [campo]: valor };
    for (const [k, v] of Object.entries(novo)) if (v) p.set(k, v);
    const qs = p.toString();
    return `/admin/feedbacks${qs ? `?${qs}` : ""}`;
  };
  const chip = (ativo: boolean) =>
    `rounded-full border px-3 py-1 text-[12px] font-bold ${ativo ? "border-accent bg-accent-soft text-accent-dark" : "border-border bg-surface text-muted"}`;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-[62px] text-[11px] font-bold uppercase text-muted-2">{rotulo}</span>
      <Link href={href(undefined)} className={chip(!filtros[campo])}>
        Todos
      </Link>
      {Object.entries(opcoes).map(([v, l]) => (
        <Link key={v} href={href(v)} className={chip(filtros[campo] === v)}>
          {l}
        </Link>
      ))}
    </div>
  );
}

export default async function AdminFeedbacksPage({ searchParams }: { searchParams: Promise<Filtros> }) {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const sp = await searchParams;
  const filtros: Filtros = {
    status: sp.status && sp.status in STATUS_FEEDBACK ? sp.status : undefined,
    tipo: sp.tipo && sp.tipo in TIPOS_FEEDBACK ? sp.tipo : undefined,
    perfil: sp.perfil && sp.perfil in PERFIS ? sp.perfil : undefined,
  };
  const [lista, resumo] = await Promise.all([listFeedbacksAdmin(filtros), resumoFeedbacks()]);
  const tipos = Object.fromEntries(Object.entries(TIPOS_FEEDBACK).map(([k, v]) => [k, v.label]));

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-xl font-extrabold">Feedbacks dos usuários</h1>
      <p className="mt-1 text-sm text-muted">
        Enviados em “Enviar feedback” (menu da conta e rodapé) e nas perguntas rápidas depois de publicar pedido, publicar vaga ou se candidatar.
        Cada novo feedback também chega por e-mail em contato@getfesta.com.br.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-accent bg-accent-soft p-3.5">
          <div className="font-display text-xl font-extrabold text-accent-dark">{resumo.novos}</div>
          <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-2">Novos (sem análise)</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="font-display text-xl font-extrabold">{resumo.total30}</div>
          <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-2">Últimos 30 dias</div>
        </div>
        <div className="col-span-2 rounded-xl border border-border bg-surface p-3.5 sm:col-span-1">
          <div className="font-display text-xl font-extrabold">{resumo.media30 ?? "—"}</div>
          <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-2">Nota média (30 dias)</div>
        </div>
      </div>

      {resumo.pesquisa.n > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-surface p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wide text-muted-2">Pesquisa geral (pop-up de 0 a 10)</h2>
          <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
              <div className="font-display text-2xl font-extrabold">{resumo.pesquisa.nps}</div>
              <div className="text-[11px] font-semibold text-muted">NPS (de -100 a 100)</div>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              <li>
                <b className="text-ok">{resumo.pesquisa.promotores}</b> indicariam (9-10)
              </li>
              <li>
                <b>{resumo.pesquisa.neutros}</b> neutros (7-8)
              </li>
              <li>
                <b className="text-danger-dark">{resumo.pesquisa.detratores}</b> insatisfeitos (0-6)
              </li>
              <li>
                <b>{resumo.pesquisa.ideias}</b> {resumo.pesquisa.ideias === 1 ? "ideia enviada" : "ideias enviadas"}
              </li>
            </ul>
          </div>
          <p className="mt-2 text-[12px] text-muted">
            {resumo.pesquisa.n} {resumo.pesquisa.n === 1 ? "resposta" : "respostas"}. Filtre por tipo “Avaliação” para ver todas.
          </p>
        </div>
      )}

      {resumo.porContexto.length > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-surface p-4">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-2">Perguntas rápidas (desde o início)</h2>
          <ul className="flex flex-col gap-1.5 text-[13px]">
            {resumo.porContexto.map((c) => (
              <li key={c.contexto} className="flex flex-wrap justify-between gap-2">
                <span>{CONTEXTOS_FEEDBACK[c.contexto as ContextoFeedback] ?? c.contexto}</span>
                <span className="font-bold">
                  {c.media} ★ <span className="font-normal text-muted">({c.n} {c.n === 1 ? "resposta" : "respostas"})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2">
        <Chips rotulo="Status" campo="status" opcoes={STATUS_FEEDBACK} filtros={filtros} />
        <Chips rotulo="Tipo" campo="tipo" opcoes={tipos} filtros={filtros} />
        <Chips rotulo="Perfil" campo="perfil" opcoes={PERFIS} filtros={filtros} />
      </div>

      <div className="mt-5 flex flex-col gap-3">
        {lista.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-[13px] text-muted">Nenhum feedback com esses filtros.</p>
        ) : (
          lista.map((fb) => <FeedbackAdminItem key={fb.id} fb={fb} />)
        )}
      </div>
    </div>
  );
}
