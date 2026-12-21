"use client";

import { useActionState } from "react";
import { salvarAlertasVagas, type AlertasActionState } from "@/lib/actions/alertas-vagas";
import { buttonClass } from "@/components/ui";
import type { AlertasVagas, CidadeAlerta } from "@/lib/data/alertas-vagas";

export default function AlertasVagasForm({ alertas, cidades, estado }: { alertas: AlertasVagas; cidades: CidadeAlerta[]; estado: string }) {
  const [state, action, pending] = useActionState<AlertasActionState, FormData>(salvarAlertasVagas, undefined);
  const todas = alertas.cidades.length === 0;

  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-[13px] leading-relaxed text-muted">
        Escolha quando avisar você sobre vagas novas da sua função. Sem nenhuma cidade marcada, avisamos de todas as cidades de {estado}.
      </p>

      <fieldset>
        <legend className="text-[11px] font-bold uppercase text-muted">Cidades que aceito trabalhar</legend>
        <div className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
          {cidades.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" name="cidades" value={c.id} defaultChecked={!todas && alertas.cidades.includes(c.id)} />
              {c.nome}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="text-[11px] font-bold uppercase text-muted">
        Valor mínimo da vaga (R$)
        <input
          name="valorMinimo"
          inputMode="decimal"
          defaultValue={alertas.valorMinimo ?? ""}
          placeholder="Ex.: 150 (deixe em branco para qualquer valor)"
          className="mt-1 w-full max-w-[320px] rounded-md border border-border px-2.5 py-2 text-sm font-normal normal-case"
        />
        <span className="mt-1 block text-[12px] font-normal normal-case text-muted">Vagas &quot;a combinar&quot; continuam avisando, porque o valor ainda não foi definido.</span>
      </label>

      <fieldset>
        <legend className="text-[11px] font-bold uppercase text-muted">Como quero ser avisado</legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="viaWhatsapp" defaultChecked={alertas.viaWhatsapp} /> WhatsApp
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="viaPush" defaultChecked={alertas.viaPush} /> Notificação no celular
          </label>
        </div>
        <p className="mt-1 text-[12px] text-muted">O aviso só chega por um canal que você já ativou na sua conta.</p>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass("primary", "sm")}>
          {pending ? "Salvando..." : "Salvar alertas"}
        </button>
        {state?.ok && <span className="text-[13px] font-semibold text-ok">Alertas salvos.</span>}
        {state?.error && <span role="alert" className="text-[13px] font-semibold text-danger-dark">{state.error}</span>}
      </div>
    </form>
  );
}
