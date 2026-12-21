"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** Botão de envio para formulários de servidor (`<form action={...}>`): enquanto
 * a ação roda, fica desabilitado e mostra "carregando", evitando clique duplo. */
export default function BotaoEnviar({
  children,
  carregando = "Aguarde...",
  className,
  disabled,
}: {
  children: ReactNode;
  carregando?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={disabled || pending} aria-busy={pending} className={className}>
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
          {carregando}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
