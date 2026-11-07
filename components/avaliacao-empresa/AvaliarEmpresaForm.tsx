"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { avaliarEmpresa, type AvaliarEmpresaState } from "@/lib/actions/avaliacoes-empresa";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";

const ROTULOS = ["Muito ruim", "Ruim", "Ok", "Boa", "Excelente"];

export const PERGUNTAS_AVALIACAO_EMPRESA = [
  { id: "pagou", texto: "Pagou o combinado em dia?" },
  { id: "briefing", texto: "Passou as informações do evento direitinho?" },
  { id: "respeito", texto: "Tratou você com respeito?" },
  { id: "horario", texto: "Respeitou o horário e a duração combinados?" },
  { id: "denovo", texto: "Você trabalharia de novo com ela?" },
] as const;

type Resposta = "sim" | "nao";

export default function AvaliarEmpresaForm({
  vagaId,
  empresaNome,
  jaAvaliou,
}: {
  vagaId: string;
  empresaNome: string;
  jaAvaliou: boolean;
}) {
  const [nota, setNota] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, Resposta>>({});
  const [comentario, setComentario] = useState("");
  const [state, action, pending] = useActionState<AvaliarEmpresaState, FormData>(avaliarEmpresa, undefined);
  const [, startTransition] = useTransition();

  if (state?.ok || jaAvaliou) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-soft text-ok">
          <Icon name="check" className="h-7 w-7" />
        </span>
        <h2 className="font-display text-[22px] font-extrabold">
          {state?.ok ? "Obrigado pela avaliação!" : "Você já avaliou esta vaga"}
        </h2>
        <p className="max-w-sm text-[14px] leading-relaxed text-muted">
          Ela ajuda outros profissionais a escolher bem as vagas. A {empresaNome} não vê o que você escreveu.
        </p>
        <Link href="/perfil-profissional" className={`${buttonClass("primary")} mt-2`}>
          Voltar ao painel
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!nota) return;
        const fd = new FormData();
        fd.set("vagaId", vagaId);
        fd.set("nota", String(nota));
        for (const [k, v] of Object.entries(respostas)) fd.set(k, v);
        fd.set("comentario", comentario);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-5"
    >
      <p className="flex items-start gap-2 rounded-xl bg-info-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-info-dark">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <b>Anônimo e só para profissionais.</b> A empresa não vê sua avaliação. Outros profissionais veem só a sua função e o
          mês, nunca o seu nome.
        </span>
      </p>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-bold">No geral, como foi trabalhar com essa empresa?</legend>
        <div role="radiogroup" aria-label="Nota de 1 a 5" className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={nota === n}
              aria-label={`${n} de 5 - ${ROTULOS[n - 1]}`}
              onClick={() => setNota(n)}
              className={`flex h-12 w-12 items-center justify-center rounded-lg transition-colors hover:bg-surface-alt ${
                n <= nota ? "text-[#e0a100]" : "text-border-strong"
              }`}
            >
              <Icon name="star" filled={n <= nota} className="h-9 w-9" />
            </button>
          ))}
          {nota > 0 && <span className="ml-2 text-[13px] font-semibold text-muted">{ROTULOS[nota - 1]}</span>}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2.5">
        <p className="text-[15px] font-bold">Na prática, a empresa…</p>
        {PERGUNTAS_AVALIACAO_EMPRESA.map((q) => {
          const r = respostas[q.id];
          const botao = (valor: Resposta, rotulo: string, cor: string) => (
            <button
              type="button"
              aria-pressed={r === valor}
              onClick={() => setRespostas((atual) => ({ ...atual, [q.id]: valor }))}
              className={`h-10 min-w-[54px] rounded-[10px] px-2.5 text-[13.5px] transition-colors ${
                r === valor ? `border-2 font-bold ${cor}` : "border border-border-strong bg-surface font-semibold text-text hover:bg-surface-alt"
              }`}
            >
              {rotulo}
            </button>
          );
          return (
            <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
              <span className="text-[14px] leading-snug">{q.texto}</span>
              <div className="flex shrink-0 gap-1.5">
                {botao("sim", "Sim", "border-ok bg-ok-soft text-ok")}
                {botao("nao", "Não", "border-danger-dark bg-danger-soft text-danger-dark")}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="aval-comentario" className="text-[15px] font-bold">
          Conte como foi <span className="font-medium text-muted">(opcional)</span>
        </label>
        <textarea
          id="aval-comentario"
          rows={4}
          maxLength={1000}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          placeholder="Ex.: equipe organizada, briefing chegou antes, pagamento no mesmo dia…"
          className="w-full resize-none rounded-xl border border-border-strong bg-surface px-3.5 py-3 text-[16px] leading-relaxed sm:text-[14.5px]"
        />
        <span className="text-[12px] text-muted">Sem ofensas nem dados pessoais. Comentários fora das regras são retirados.</span>
      </div>

      {state?.error && <p className="text-[13px] font-semibold text-danger-dark">{state.error}</p>}
      <button
        type="submit"
        disabled={!nota || pending}
        className={`${buttonClass("primary")} w-full disabled:bg-surface-alt disabled:text-muted disabled:opacity-100`}
      >
        {pending ? "Enviando..." : nota ? "Enviar avaliação" : "Dê uma nota de 1 a 5 para enviar"}
      </button>
    </form>
  );
}
