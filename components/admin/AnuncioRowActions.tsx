"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  alternarAnuncioAtivo,
  moverAnuncio,
  removerAnuncio,
} from "@/lib/actions/anuncios";

const botao =
  "inline-flex min-h-9 items-center rounded-md border border-border-strong px-2.5 text-[12px] font-bold hover:bg-surface-alt disabled:opacity-50";

export default function AnuncioRowActions({
  id,
  ativo,
  isPrimeiro,
  isUltimo,
}: {
  id: string;
  ativo: boolean;
  isPrimeiro: boolean;
  isUltimo: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(acao: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const r = await acao();
      if (r?.error) window.alert(r.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-label="Subir na ordem"
        disabled={pending || isPrimeiro}
        onClick={() => run(() => moverAnuncio(id, "cima"))}
        className={botao}
      >
        ↑
      </button>
      <button
        type="button"
        aria-label="Descer na ordem"
        disabled={pending || isUltimo}
        onClick={() => run(() => moverAnuncio(id, "baixo"))}
        className={botao}
      >
        ↓
      </button>
      <Link href={`/admin/anuncios/${id}/editar`} className={botao}>
        Editar
      </Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => alternarAnuncioAtivo(id))}
        className={botao}
      >
        {ativo ? "Pausar" : "Ativar"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (
            window.confirm(
              "Remover este anúncio? Os números de cliques dele também somem.",
            )
          )
            run(() => removerAnuncio(id));
        }}
        className={`${botao} text-danger-dark`}
      >
        Remover
      </button>
    </div>
  );
}
