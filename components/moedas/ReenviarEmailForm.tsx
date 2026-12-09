"use client";

import { useActionState } from "react";
import { reenviarConfirmacaoEmail, type MoedasActionState } from "@/lib/actions/moedas";

export default function ReenviarEmailForm() {
  const [state, action, pending] = useActionState<MoedasActionState, FormData>(reenviarConfirmacaoEmail, undefined);
  return (
    <form action={action} className="mt-2">
      <button
        disabled={pending}
        className="rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-60"
      >
        {pending ? "Enviando…" : "Reenviar e-mail de confirmação"}
      </button>
      {state?.error && <p role="alert" className="mt-2 text-[12.5px] font-semibold text-danger-dark">{state.error}</p>}
      {state?.success && <p className="mt-2 text-[12.5px] font-semibold text-ok">{state.success}</p>}
    </form>
  );
}
