"use client";

import { useActionState, useState, useTransition } from "react";
import { pedirCodigoAssinatura, verificarCodigoAssinatura, type CodigoState, type VerificarState } from "@/lib/actions/assinatura-cliente";
import { buttonClass } from "@/components/ui";

const INPUT = "w-full rounded-md border border-border bg-surface px-3 py-3 text-[16px]";

/** Portão do link: o cliente pede o código, digita código + CPF e só então vê o contrato. */
export default function CodigoForm({
  token,
  telefoneMascarado,
  emailMascarado,
}: {
  token: string;
  telefoneMascarado: string;
  emailMascarado: string;
}) {
  const [envio, setEnvio] = useState<CodigoState>(undefined);
  const [enviando, iniciar] = useTransition();
  const [state, action, verificando] = useActionState<VerificarState, FormData>(verificarCodigoAssinatura.bind(null, token), undefined);

  const pedir = (canal: "whatsapp" | "email") =>
    iniciar(async () => {
      setEnvio(await pedirCodigoAssinatura(token, canal));
    });

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5 shadow-card">
      <div>
        <h2 className="text-[17px] font-extrabold">Confirme que é você</h2>
        <p className="mt-1 text-[13.5px] text-muted">
          Este contrato tem dados pessoais, então só abre depois que você confirmar o código e o seu CPF.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[12px] font-bold uppercase text-muted-2">1. Receba o código</p>
        <div className="flex flex-wrap gap-2">
          {telefoneMascarado && (
            <button type="button" onClick={() => pedir("whatsapp")} disabled={enviando} className={buttonClass("whatsapp", "md")}>
              {enviando ? "Enviando..." : `Receber no WhatsApp ${telefoneMascarado}`}
            </button>
          )}
          {emailMascarado && (
            <button type="button" onClick={() => pedir("email")} disabled={enviando} className={buttonClass("secondary", "md")}>
              Receber por e-mail {emailMascarado}
            </button>
          )}
        </div>
        {envio?.ok && (
          <p role="status" className="rounded-md bg-ok-soft px-3 py-2 text-[13px] font-semibold text-ok">
            Código enviado {envio.canal === "whatsapp" ? "para o WhatsApp" : "para o e-mail"} {envio.destino}. Vale por 10 minutos.
          </p>
        )}
        {envio?.erro && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] font-semibold text-danger-dark">
            {envio.erro}
          </p>
        )}
        <p className="text-[12px] text-muted">Não chegou? Peça o código à empresa: ela também pode gerar um para você.</p>
      </div>

      <form action={action} className="flex flex-col gap-3">
        <p className="text-[12px] font-bold uppercase text-muted-2">2. Digite o código e seu CPF</p>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase text-muted-2">Código de 6 números</span>
          <input name="codigo" required inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="000000" className={INPUT} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase text-muted-2">Seu CPF</span>
          <input name="cpf" required inputMode="numeric" maxLength={14} autoComplete="off" placeholder="000.000.000-00" className={INPUT} />
        </label>
        {state?.erro && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] font-semibold text-danger-dark">
            {state.erro}
          </p>
        )}
        <button type="submit" disabled={verificando} className={buttonClass("primary", "lg")}>
          {verificando ? "Conferindo..." : "Abrir o contrato"}
        </button>
      </form>
    </div>
  );
}
