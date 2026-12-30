"use client";

import { useState, useTransition } from "react";
import { alternarFreela } from "@/lib/actions/freelas";
import { toast } from "@/lib/toast";

/** ⭐ Salvar / tirar dos "Meus freelas". */
export default function FreelaFavoritoButton({ profissionalId, inicial, compacto = false }: { profissionalId: string; inicial: boolean; compacto?: boolean }) {
  const [favorito, setFavorito] = useState(inicial);
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      aria-pressed={favorito}
      onClick={() =>
        iniciar(async () => {
          const r = await alternarFreela(profissionalId);
          if (r?.error) toast(r.error, "erro");
          else if (r?.favorito !== undefined) {
            setFavorito(r.favorito);
            toast(r.favorito ? "Salvo nos seus freelas ⭐" : "Removido dos seus freelas");
          }
        })
      }
      className={`rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-colors ${
        favorito ? "border-gold bg-gold-soft text-[#8a6300]" : "border-border-strong bg-surface text-text hover:bg-surface-alt"
      }`}
    >
      {favorito ? "⭐" : "☆"} {compacto ? (favorito ? "Salvo" : "Salvar") : favorito ? "Nos meus freelas" : "Salvar nos meus freelas"}
    </button>
  );
}
