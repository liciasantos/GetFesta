"use client";

import { useActionState, useState } from "react";
import { salvarVagaComoModelo, type ModeloVagaState } from "@/lib/actions/vaga-modelos";
import { buttonClass } from "@/components/ui";

/** "Salvar como modelo": pede um nome e guarda os dados da vaga para publicar de novo só trocando a data. */
export default function SalvarModeloVagaButton({ vagaId }: { vagaId: string }) {
  const [state, action, pending] = useActionState<ModeloVagaState, FormData>(salvarVagaComoModelo.bind(null, vagaId), undefined);
  const [aberto, setAberto] = useState(false);

  if (state?.ok) return <span className="text-[12.5px] font-semibold text-ok">✓ Modelo salvo. Ele aparece em &quot;Publicar vaga&quot;.</span>;
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className="text-[12.5px] font-bold text-accent-dark underline">
        Salvar como modelo
      </button>
    );
  return (
    <form action={action} className="flex w-full flex-wrap items-center gap-2">
      <input
        name="nome"
        autoFocus
        maxLength={80}
        placeholder="Nome do modelo (ex.: Garçom casamento)"
        className="min-w-0 flex-1 basis-56 rounded-md border border-border px-3 py-2 text-[13px]"
      />
      <button type="submit" disabled={pending} className={buttonClass("primary", "sm")}>
        {pending ? "Salvando..." : "Salvar"}
      </button>
      <button type="button" onClick={() => setAberto(false)} className="text-[12.5px] font-semibold text-muted underline">
        Cancelar
      </button>
      {state?.error && <p role="alert" className="w-full text-[12px] font-semibold text-accent-dark">{state.error}</p>}
    </form>
  );
}
