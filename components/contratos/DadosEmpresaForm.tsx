"use client";

import { useActionState, useEffect } from "react";
import { salvarDadosEmpresaContrato, type ContratoActionState } from "@/lib/actions/contratos";
import { buttonClass } from "@/components/ui";
import { toast } from "@/lib/toast";
import type { DadosEmpresaContrato } from "@/lib/contratos";

const INPUT = "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[16px] sm:text-sm";
const LABEL = "text-[11px] font-bold uppercase text-muted-2";

export default function DadosEmpresaForm({ dados }: { dados: DadosEmpresaContrato }) {
  const [state, formAction, pending] = useActionState<ContratoActionState, FormData>(salvarDadosEmpresaContrato, undefined);

  useEffect(() => {
    if (state?.ok) toast("Dados da empresa salvos");
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <p className="text-[12.5px] text-muted">
        Logo, razão social ({dados.razaoSocial}) e CNPJ ({dados.cnpj}) vêm do{" "}
        <a href="/painel/perfil" className="font-bold text-accent-dark underline">
          perfil da empresa
        </a>
        . Aqui você completa o que mais aparece nos contratos.
      </p>
      <label className="flex flex-col gap-1">
        <span className={LABEL}>Endereço da empresa</span>
        <input name="endereco" defaultValue={dados.endereco} maxLength={300} placeholder="Rua, número, bairro, cidade, CEP" className={INPUT} autoComplete="off" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Representante (quem assina)</span>
          <input name="representante" defaultValue={dados.representante} maxLength={120} placeholder="Nome do responsável" className={INPUT} autoComplete="off" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Foro (cidade do contrato)</span>
          <input name="foro" defaultValue={dados.foro} maxLength={120} placeholder="Ex: Araruama, RJ" className={INPUT} autoComplete="off" />
        </label>
      </div>
      <p className="-mb-1 mt-1 text-[11px] font-bold uppercase text-muted-2">Contato no topo do contrato</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Instagram</span>
          <input name="instagram" defaultValue={dados.instagram} maxLength={100} placeholder="@suaempresa" className={INPUT} autoComplete="off" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Site</span>
          <input name="site" defaultValue={dados.site} maxLength={150} placeholder="www.suaempresa.com.br" className={INPUT} autoComplete="off" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Telefone</span>
          <input name="telefone" defaultValue={dados.telefone} maxLength={20} placeholder="(21) 99999-0000" className={INPUT} autoComplete="off" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={LABEL}>Dados para pagamento</span>
        <textarea
          name="pagamentoInfo"
          defaultValue={dados.pagamentoInfo}
          maxLength={400}
          rows={2}
          placeholder="Ex: Pix (CNPJ) 00.000.000/0001-00, Banco X, ag. 0000, conta 00000-0"
          className={INPUT}
        />
      </label>
      {state?.error && <p className="text-[12.5px] font-semibold text-danger-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className={`${buttonClass("primary", "sm")} self-start`}>
        {pending ? "Salvando..." : "Salvar dados"}
      </button>
    </form>
  );
}
