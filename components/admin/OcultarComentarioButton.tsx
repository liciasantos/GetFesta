"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { alternarComentarioOculto } from "@/lib/actions/avaliacoes-empresa";

export default function OcultarComentarioButton({ id, oculto }: { id: string; oculto: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await alternarComentarioOculto(id);
          if (r?.error) window.alert(r.error);
          router.refresh();
        })
      }
      className="inline-flex min-h-9 items-center rounded-md border border-border-strong px-2.5 text-[12px] font-bold hover:bg-surface-alt disabled:opacity-50"
    >
      {oculto ? "Mostrar comentário" : "Ocultar comentário"}
    </button>
  );
}
