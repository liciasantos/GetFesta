"use client";

import { useState, useTransition } from "react";
import { convidarFreela } from "@/lib/actions/freelas";
import { toast } from "@/lib/toast";
import { buttonClass } from "@/components/ui";

export default function ConvidarFreelaButton({ vagaId, profissionalId, convidado }: { vagaId: string; profissionalId: string; convidado: boolean }) {
  const [enviado, setEnviado] = useState(convidado);
  const [pendente, iniciar] = useTransition();
  if (enviado) return <span className="text-[12.5px] font-bold text-ok">✓ Convite enviado</span>;
  return (
    <button
      type="button"
      disabled={pendente}
      className={buttonClass("primary", "sm")}
      onClick={() =>
        iniciar(async () => {
          const r = await convidarFreela(vagaId, profissionalId);
          if (r?.error) toast(r.error, "erro");
          else {
            setEnviado(true);
            toast("Convite enviado! Ele recebe o aviso agora.");
          }
        })
      }
    >
      {pendente ? "Enviando..." : "💌 Convidar"}
    </button>
  );
}
