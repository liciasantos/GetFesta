"use client";

import { useActionState, useRef } from "react";
import { criarItemCatalogo, type CatalogoState } from "@/lib/actions/catalogo";
import { buttonClass } from "@/components/ui";

export default function NovoItemCatalogoForm() {
  const [state, action, pending] = useActionState<CatalogoState, FormData>(async (prev, fd) => {
    const r = await criarItemCatalogo(prev, fd);
    if (r?.ok) formRef.current?.reset();
    return r;
  }, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={action} className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4">
      <label className="flex min-w-0 flex-1 basis-60 flex-col gap-1 text-[11px] font-bold uppercase text-muted-2">
        Serviço
        <input name="nome" required maxLength={120} placeholder="Ex.: Recreação por 2 horas" className="rounded-md border border-border px-3 py-2.5 text-[15px] font-normal normal-case text-text" />
      </label>
      <label className="flex w-36 flex-col gap-1 text-[11px] font-bold uppercase text-muted-2">
        Preço (R$)
        <input name="preco" inputMode="decimal" placeholder="800,00" className="rounded-md border border-border px-3 py-2.5 text-[15px] font-normal normal-case text-text" />
      </label>
      <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
        {pending ? "Salvando..." : "+ Adicionar"}
      </button>
      {state?.error && (
        <p role="alert" className="w-full text-[12.5px] font-semibold text-danger-dark">
          {state.error}
        </p>
      )}
    </form>
  );
}
