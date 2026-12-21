"use client";

import { useActionState, useState } from "react";
import { aceitarProposta, recusarProposta, type AceiteActionState } from "@/lib/actions/propostas-publico";
import { TEXTO_ACEITE_PROPOSTA } from "@/lib/propostas-aceite";
import { buttonClass } from "@/components/ui";

export default function AceitarPropostaForm({ token, empresa }: { token: string; empresa: string }) {
  const [aceite, aceitar, aceitando] = useActionState<AceiteActionState, FormData>(aceitarProposta.bind(null, token), undefined);
  const [recusa, recusar, recusando] = useActionState<AceiteActionState, FormData>(recusarProposta.bind(null, token), undefined);
  const [recusando_, setRecusando] = useState(false);

  return (
    <section id="aceite" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="font-display text-[18px] font-extrabold">Gostou da proposta?</h2>
      <p className="mt-1 text-[13.5px] text-muted">Aceite aqui mesmo e {empresa} é avisada na hora. Seu nome, a data, a hora e o IP ficam registrados.</p>

      <form action={aceitar} className="mt-4 flex flex-col gap-3">
        <label className="text-[11px] font-bold uppercase text-muted">
          Seu nome completo
          <input
            name="nome"
            autoComplete="name"
            maxLength={180}
            required
            className="mt-1 w-full rounded-md border border-border px-3 py-2.5 text-[15px] font-normal normal-case"
            placeholder="Nome e sobrenome"
          />
        </label>
        <label className="flex items-start gap-2 text-[13.5px] leading-snug">
          <input type="checkbox" name="confirmo" className="mt-0.5 h-4 w-4" />
          <span>{TEXTO_ACEITE_PROPOSTA}</span>
        </label>
        {aceite?.error && (
          <p role="alert" className="text-[13px] font-semibold text-danger-dark">
            {aceite.error}
          </p>
        )}
        <button type="submit" disabled={aceitando} className={`${buttonClass("primary", "lg")} w-full justify-center sm:w-auto sm:self-start`}>
          {aceitando ? "Registrando..." : "Aceitar proposta"}
        </button>
      </form>

      <div className="mt-5 border-t border-border pt-4">
        {!recusando_ ? (
          <button type="button" onClick={() => setRecusando(true)} className="text-[13px] font-semibold text-muted underline hover:text-text">
            Não vou fechar
          </button>
        ) : (
          <form action={recusar} className="flex flex-col gap-2">
            <label className="text-[11px] font-bold uppercase text-muted">
              Quer contar o motivo? (opcional)
              <textarea name="motivo" rows={2} maxLength={300} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-[14px] font-normal normal-case" />
            </label>
            {recusa?.error && (
              <p role="alert" className="text-[13px] font-semibold text-danger-dark">
                {recusa.error}
              </p>
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={recusando} className={buttonClass("secondary", "sm")}>
                {recusando ? "Enviando..." : "Recusar proposta"}
              </button>
              <button type="button" onClick={() => setRecusando(false)} className="text-[13px] font-semibold text-muted underline">
                Voltar
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
