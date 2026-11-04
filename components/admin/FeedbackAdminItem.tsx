"use client";

import { useActionState, useTransition } from "react";
import { atualizarFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { CONTEXTOS_FEEDBACK, STATUS_FEEDBACK, TIPOS_FEEDBACK, perguntaPorNotaNps, type ContextoFeedback, type TipoFeedback } from "@/lib/feedback";
import type { FeedbackAdmin } from "@/lib/data/feedback";
import { buttonClass } from "@/components/ui";
import { Estrelas } from "@/components/Icon";

const TIPO_COR: Record<string, string> = {
  sugestao: "bg-info-soft text-info-dark",
  problema: "bg-danger-soft text-danger-dark",
  elogio: "bg-ok-soft text-ok",
  avaliacao: "bg-gold-soft text-[#8a6300]",
};
const PERFIL_LABEL: Record<string, string> = { cliente: "Cliente", empresa: "Empresa", profissional: "Profissional" };

export default function FeedbackAdminItem({ fb }: { fb: FeedbackAdmin }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(atualizarFeedback, undefined);
  const [, startTransition] = useTransition();

  return (
    <article className={`rounded-xl border bg-surface p-4 ${fb.status === "novo" ? "border-accent-soft-2" : "border-border"}`}>
      <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12.5px]">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${TIPO_COR[fb.tipo] ?? "bg-surface-alt"}`}>
          {fb.nota_nps !== null ? "Pesquisa geral" : (TIPOS_FEEDBACK[fb.tipo as TipoFeedback]?.label ?? fb.tipo)}
        </span>
        <b className="text-[13.5px]">{fb.nome}</b>
        <span className="text-muted">{PERFIL_LABEL[fb.perfil] ?? fb.perfil}</span>
        {fb.nota && <Estrelas nota={fb.nota} />}
        {fb.nota_nps !== null && (
          <span
            className={`rounded-md px-1.5 py-0.5 text-[12px] font-extrabold ${
              fb.nota_nps >= 9 ? "bg-ok-soft text-ok" : fb.nota_nps >= 7 ? "bg-surface-alt text-text" : "bg-danger-soft text-danger-dark"
            }`}
          >
            Nota {fb.nota_nps}/10
          </span>
        )}
        <span className="ml-auto text-muted-2">{fb.quando}</span>
      </header>

      {fb.contexto && fb.nota_nps === null && (
        <p className="mt-2 text-[12.5px] text-muted">{CONTEXTOS_FEEDBACK[fb.contexto as ContextoFeedback] ?? fb.contexto}</p>
      )}
      {fb.mensagem && (
        <div className="mt-2">
          {fb.nota_nps !== null && <p className="text-[12px] font-bold text-muted-2">{perguntaPorNotaNps(fb.nota_nps)}</p>}
          <p className="whitespace-pre-wrap break-words text-[14px]">{fb.mensagem}</p>
        </div>
      )}
      {fb.desejo && (
        <div className="mt-2 rounded-lg bg-accent-soft/60 px-3 py-2">
          <p className="text-[12px] font-bold text-accent-dark">O que gostaria que a GetFesta tivesse</p>
          <p className="whitespace-pre-wrap break-words text-[14px]">{fb.desejo}</p>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {fb.pagina && (
          <span>
            Página:{" "}
            <a href={fb.pagina} target="_blank" rel="noreferrer" className="font-semibold text-accent-dark underline">
              {fb.pagina}
            </a>
          </span>
        )}
        {fb.dispositivo && <span>Aparelho: {fb.dispositivo}</span>}
        {fb.email && (
          <a href={`mailto:${fb.email}?subject=${encodeURIComponent("Sobre seu feedback na GetFesta")}`} className="font-semibold text-accent-dark underline">
            Responder por e-mail
          </a>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => action(fd));
        }}
        className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-start"
      >
        <input type="hidden" name="id" value={fb.id} />
        <select name="status" defaultValue={fb.status} className="rounded-md border border-border bg-surface px-2.5 py-2 text-[13px]">
          {Object.entries(STATUS_FEEDBACK).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <input
          name="notaAdmin"
          defaultValue={fb.nota_admin ?? ""}
          placeholder="Anotação interna (opcional)"
          className="min-w-0 flex-1 rounded-md border border-border px-2.5 py-2 text-[13px]"
        />
        <div className="flex items-center gap-2">
          <button disabled={pending} className={buttonClass("secondary", "sm")}>
            {pending ? "Salvando..." : "Salvar"}
          </button>
          {state?.ok && <span className="text-[12px] font-semibold text-ok">Salvo!</span>}
          {state?.error && <span className="text-[12px] font-semibold text-danger-dark">{state.error}</span>}
        </div>
      </form>
    </article>
  );
}
