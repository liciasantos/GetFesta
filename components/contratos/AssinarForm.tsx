"use client";

import { useActionState } from "react";
import { assinarContrato, type AssinarState } from "@/lib/actions/contratos";
import { buttonClass } from "@/components/ui";

const INPUT = "w-full rounded-md border border-border bg-surface px-3 py-3 text-[16px]";

export default function AssinarForm({ token, nomeSugerido, textoAceite }: { token: string; nomeSugerido: string; textoAceite: string }) {
  const [state, action, pendente] = useActionState<AssinarState, FormData>(assinarContrato.bind(null, token), undefined);

  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card">
      <div>
        <h2 className="text-[17px] font-extrabold">Assinar o contrato</h2>
        <p className="mt-1 text-[13px] text-muted">Leia o contrato acima. Se estiver tudo certo, confirme seu nome e assine.</p>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] font-bold uppercase text-muted-2">Seu nome completo</span>
        <input name="nome" defaultValue={state?.nome ?? nomeSugerido} required maxLength={180} autoComplete="name" className={INPUT} />
      </label>
      <label className="flex items-start gap-2.5 text-[13.5px] leading-snug">
        <input type="checkbox" name="aceite" defaultChecked={!!state} required className="mt-1 h-5 w-5 shrink-0" />
        <span>{textoAceite}</span>
      </label>
      {state?.error && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] font-semibold text-danger-dark">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pendente} className={buttonClass("primary", "lg")}>
        {pendente ? "Assinando..." : "Assinar contrato"}
      </button>
      <p className="text-[11.5px] text-muted">
        Guardamos seu nome, CPF, data, hora e o endereço IP como prova da assinatura. Esses dados ficam só neste contrato.
      </p>
    </form>
  );
}
