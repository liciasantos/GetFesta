"use client";

import { useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { enviarFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { CONTEXTOS_FEEDBACK, type ContextoFeedback } from "@/lib/feedback";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { dispositivoAtual } from "@/components/feedback/dispositivo";

const ROTULOS = ["Muito difícil", "Difícil", "Ok", "Fácil", "Muito fácil"];

function chave(contexto: string) {
  return `gf_feedback_${contexto}`;
}

const semAssinatura = () => () => {};

/** Pergunta rápida (nota de 1 a 5 + comentário opcional) logo depois de uma
 * ação importante. Aparece uma vez só: some de vez ao responder ou dispensar
 * (localStorage) - e o servidor já não renderiza se a pessoa respondeu antes
 * em outro aparelho (`jaRespondeu`). */
export default function FeedbackRapido({
  contexto,
  jaRespondeu = false,
  className = "",
}: {
  contexto: ContextoFeedback;
  jaRespondeu?: boolean;
  className?: string;
}) {
  // no servidor (e antes de hidratar) conta como dispensado: nada pisca
  const dispensadoAntes = useSyncExternalStore(
    semAssinatura,
    () => {
      try {
        return !!localStorage.getItem(chave(contexto));
      } catch {
        return false;
      }
    },
    () => true
  );
  const [fechado, setFechado] = useState(false);
  const [nota, setNota] = useState(0);
  const [state, formAction, pending] = useActionState<FeedbackState, FormData>(enviarFeedback, undefined);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!state?.ok) return;
    try {
      localStorage.setItem(chave(contexto), "respondido");
    } catch {}
  }, [state?.ok, contexto]);

  function dispensar() {
    try {
      localStorage.setItem(chave(contexto), "dispensado");
    } catch {}
    setFechado(true);
  }

  // depois de responder, o localStorage já marca "respondido" - mas o
  // agradecimento tem que continuar na tela
  if (!state?.ok && (jaRespondeu || dispensadoAntes || fechado)) return null;

  if (state?.ok) {
    return (
      <div className={`flex items-center gap-2.5 rounded-xl border border-border bg-surface p-4 text-left text-[13.5px] ${className}`}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
          <Icon name="check" className="h-4 w-4" />
        </span>
        <span>
          <b>Obrigado pela resposta!</b> Ela ajuda a gente a melhorar o site.
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("dispositivo", dispositivoAtual());
        fd.set("pagina", window.location.pathname);
        startTransition(() => formAction(fd));
      }}
      className={`relative rounded-xl border border-border bg-surface p-4 text-left ${className}`}
    >
      <input type="hidden" name="tipo" value="avaliacao" />
      <input type="hidden" name="contexto" value={contexto} />
      <input type="hidden" name="nota" value={nota || ""} />

      <button
        type="button"
        onClick={dispensar}
        aria-label="Agora não"
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-muted-2 hover:bg-surface-alt hover:text-text"
      >
        <Icon name="x" className="h-4 w-4" />
      </button>

      <p className="pr-8 text-[14px] font-bold">{CONTEXTOS_FEEDBACK[contexto]}</p>
      <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Nota de 1 a 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={nota === n}
            aria-label={`${n} - ${ROTULOS[n - 1]}`}
            onClick={() => setNota(n)}
            className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-surface-alt ${
              n <= nota ? "text-[#e0a100]" : "text-border-strong"
            }`}
          >
            <Icon name="star" filled={n <= nota} className="h-7 w-7" />
          </button>
        ))}
        {nota > 0 && <span className="ml-1.5 text-[12.5px] font-semibold text-muted">{ROTULOS[nota - 1]}</span>}
      </div>

      {nota > 0 && (
        <div className="mt-3 flex flex-col gap-2.5">
          <textarea
            name="mensagem"
            rows={2}
            maxLength={3000}
            placeholder={nota <= 3 ? "O que podemos melhorar? (opcional)" : "Quer contar algo mais? (opcional)"}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-[16px] sm:text-[13.5px]"
          />
          {state?.error && <p className="text-[12.5px] font-semibold text-danger-dark">{state.error}</p>}
          <button type="submit" disabled={pending} className={`${buttonClass("primary", "sm")} self-start`}>
            {pending ? "Enviando..." : "Enviar"}
          </button>
        </div>
      )}
    </form>
  );
}
