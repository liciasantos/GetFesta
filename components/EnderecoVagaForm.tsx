"use client";

import { useActionState, useEffect } from "react";
import { salvarEnderecoVaga, type EnderecoVagaState } from "@/lib/actions/vagas";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { toast } from "@/lib/toast";

/** Campos de endereço do evento - usados no formulário de vaga (sem `vagaId`,
 * vão junto com o resto) e sozinhos na página da vaga (com `vagaId`, salvam
 * na hora, inclusive depois de fechar com o profissional). */
export function CamposEndereco({ endereco, instrucoes }: { endereco?: string | null; instrucoes?: string | null }) {
  const campo = "rounded-md border border-border px-3 py-2.5 text-[16px] sm:text-sm";
  return (
    <>
      <div className="flex flex-col gap-1">
        <label htmlFor="vaga-endereco" className="text-[11px] font-bold uppercase text-muted-2">
          Endereço completo do evento
        </label>
        <input
          id="vaga-endereco"
          name="endereco"
          maxLength={300}
          defaultValue={endereco ?? ""}
          placeholder="Rua, número, complemento, bairro, cidade, CEP"
          autoComplete="off"
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="vaga-endereco-instrucoes" className="text-[11px] font-bold uppercase text-muted-2">
          Como chegar / quem procurar <span className="font-semibold normal-case">(opcional)</span>
        </label>
        <textarea
          id="vaga-endereco-instrucoes"
          name="enderecoInstrucoes"
          rows={2}
          maxLength={500}
          defaultValue={instrucoes ?? ""}
          placeholder="Ex: Salão de festas no 2º andar, entrada de serviço pela rua lateral. Procurar a Carla."
          className={campo}
        />
      </div>
      <p className="flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
        <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Só o profissional que você escolher vê o endereço. Na vaga publicada aparecem apenas a cidade e o bairro.
      </p>
    </>
  );
}

export default function EnderecoVagaForm({
  vagaId,
  endereco,
  instrucoes,
  temSelecionado,
}: {
  vagaId: string;
  endereco: string | null;
  instrucoes: string | null;
  temSelecionado: boolean;
}) {
  const [state, formAction, pending] = useActionState<EnderecoVagaState, FormData>(
    salvarEnderecoVaga.bind(null, vagaId),
    undefined
  );

  useEffect(() => {
    if (state?.ok) toast(temSelecionado ? "Endereço salvo e enviado ao profissional" : "Endereço salvo");
  }, [state, temSelecionado]);

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <h2 className="flex items-center gap-1.5 text-[14px] font-extrabold">
        <Icon name="pin" className="h-4 w-4 text-accent-dark" /> Endereço do evento
      </h2>
      {!endereco && temSelecionado && (
        <p className="rounded-lg bg-note-bg p-2.5 text-[12.5px] text-note-text">
          Você já fechou com o profissional: informe o endereço para ele ter tudo na plataforma.
        </p>
      )}
      <CamposEndereco endereco={endereco} instrucoes={instrucoes} />
      {state?.error && <p className="text-[12.5px] font-semibold text-danger-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className={`${buttonClass("primary", "sm")} self-start`}>
        {pending ? "Salvando..." : "Salvar endereço"}
      </button>
    </form>
  );
}
