"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { enviarFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { buttonClass } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";
import { dispositivoAtual } from "@/components/feedback/dispositivo";

const OPCOES: { valor: "sugestao" | "problema" | "elogio"; label: string; desc: string; icon: IconName; placeholder: string }[] = [
  {
    valor: "sugestao",
    label: "Sugestão",
    desc: "Uma ideia pra melhorar",
    icon: "lightbulb",
    placeholder: "Ex.: Seria ótimo poder filtrar os pedidos por bairro…",
  },
  {
    valor: "problema",
    label: "Problema",
    desc: "Algo não funcionou",
    icon: "alert",
    placeholder: "O que você tentou fazer e o que aconteceu? Ex.: Cliquei em salvar a foto e apareceu um erro…",
  },
  {
    valor: "elogio",
    label: "Elogio",
    desc: "Algo que você curtiu",
    icon: "star",
    placeholder: "Conta pra gente o que funcionou bem pra você…",
  },
];

export default function FeedbackForm({ pagina, voltarPara }: { pagina: string | null; voltarPara: string }) {
  const [tipo, setTipo] = useState<(typeof OPCOES)[number]["valor"]>("sugestao");
  const [state, formAction, pending] = useActionState<FeedbackState, FormData>(enviarFeedback, undefined);
  const [, startTransition] = useTransition();
  const opcao = OPCOES.find((o) => o.valor === tipo)!;

  if (state?.ok) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ok-soft text-ok">
          <Icon name="check" className="h-7 w-7" />
        </span>
        <h2 className="mt-4 font-display text-[20px] font-extrabold">Recebemos, obrigado!</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-muted">
          Lemos cada mensagem. Quando sua ideia ou correção entrar no site, a gente avisa.
        </p>
        <Link href={voltarPara} className={`${buttonClass("primary", "md")} mt-6`}>
          Voltar
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("dispositivo", dispositivoAtual());
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <input type="hidden" name="tipo" value={tipo} />
      {pagina && <input type="hidden" name="pagina" value={pagina} />}

      <fieldset>
        <legend className="mb-2 text-[13px] font-bold">Sobre o que você quer falar?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {OPCOES.map((o) => {
            const ativo = o.valor === tipo;
            return (
              <button
                key={o.valor}
                type="button"
                onClick={() => setTipo(o.valor)}
                aria-pressed={ativo}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors sm:flex-col sm:items-start sm:gap-2 ${
                  ativo ? "border-accent bg-accent-soft" : "border-border hover:bg-surface-alt"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    ativo ? "bg-accent text-white" : "bg-surface-alt text-muted"
                  }`}
                >
                  <Icon name={o.icon} className="h-[18px] w-[18px]" />
                </span>
                <span>
                  <span className={`block text-[14px] font-bold ${ativo ? "text-accent-dark" : ""}`}>{o.label}</span>
                  <span className="block text-[12px] text-muted">{o.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Sua mensagem</span>
        <textarea
          name="mensagem"
          required
          minLength={5}
          maxLength={3000}
          rows={6}
          placeholder={opcao.placeholder}
          className="rounded-lg border border-border bg-surface px-3 py-2.5 text-[16px] sm:text-[14px]"
        />
        <span className="text-[12px] text-muted-2">
          A página em que você estava e o tipo de aparelho vão junto, pra gente entender melhor.
        </span>
      </label>

      {state?.error && <p className="text-[13px] font-semibold text-danger-dark">{state.error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
          {pending ? "Enviando..." : "Enviar feedback"}
        </button>
        <Link href={voltarPara} className="text-[13px] font-semibold text-muted underline">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
