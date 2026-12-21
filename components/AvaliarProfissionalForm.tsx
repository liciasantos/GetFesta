"use client";

import { useActionState, useState } from "react";
import { Icon, Estrelas } from "@/components/Icon";
import { avaliarProfissional, type AvaliarProfissionalState } from "@/lib/actions/vagas";
import { buttonClass } from "@/components/ui";
import { motivoPorSlug, motivosDaNota, tituloMotivos } from "@/lib/avaliacao-motivos";

const FRASE_NOTA = ["", "Ruim", "Pode melhorar", "Bom", "Muito bom", "Excelente"];

export default function AvaliarProfissionalForm({
  vagaId,
  profissionalId,
  profissionalNome,
  avaliacaoAtual,
}: {
  vagaId: string;
  profissionalId: string;
  profissionalNome: string;
  avaliacaoAtual: { nota: number; comentario: string | null; motivos?: string[] } | null;
}) {
  const [state, formAction, pending] = useActionState<AvaliarProfissionalState, FormData>(avaliarProfissional, undefined);
  const [nota, setNota] = useState(avaliacaoAtual?.nota ?? 0);
  const [motivos, setMotivos] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState(false);

  if (state?.success || avaliacaoAtual) {
    const notaExibida = state?.success ? nota : avaliacaoAtual!.nota;
    const motivosExibidos = state?.success ? motivos : (avaliacaoAtual?.motivos ?? []);
    return (
      <div className="mt-3 rounded-lg bg-accent-soft p-3">
        <p className="text-[12.5px] font-bold text-accent-dark">
          Você avaliou {profissionalNome}: <Estrelas nota={notaExibida} />
        </p>
        {motivosExibidos.length > 0 && (
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {motivosExibidos.map((s) => {
              const m = motivoPorSlug(s);
              return m ? (
                <span key={s} className="rounded-full bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-accent-dark">
                  {m.emoji} {m.rotulo}
                </span>
              ) : null;
            })}
          </p>
        )}
      </div>
    );
  }

  const trocarNota = (n: number) => {
    // ao trocar entre "bom" e "ruim" os motivos mudam, então limpamos a escolha
    if ((n >= 4) !== (nota >= 4)) setMotivos([]);
    setNota(n);
  };
  const alternar = (slug: string) => setMotivos((ms) => (ms.includes(slug) ? ms.filter((x) => x !== slug) : ms.length >= 4 ? ms : [...ms, slug]));

  return (
    <form action={formAction} className="mt-3 rounded-2xl border border-border bg-surface p-4">
      <input type="hidden" name="vagaId" value={vagaId} />
      <input type="hidden" name="profissionalId" value={profissionalId} />
      <input type="hidden" name="nota" value={nota} />
      {motivos.map((m) => (
        <input key={m} type="hidden" name="motivos" value={m} />
      ))}

      <p className="text-center text-[13px] font-semibold text-muted">Como foi o trabalho de</p>
      <p className="text-center font-display text-[20px] font-extrabold">{profissionalNome}?</p>

      <div className="mt-3 flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => trocarNota(n)}
            className={`flex h-12 w-12 items-center justify-center transition-transform active:scale-90 ${n <= nota ? "text-gold" : "text-border-strong"}`}
            aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
            aria-pressed={n <= nota}
          >
            <Icon name="star" filled={n <= nota} className="h-9 w-9" />
          </button>
        ))}
      </div>
      <p className="mt-1 h-5 text-center text-[13px] font-bold text-muted" aria-live="polite">
        {FRASE_NOTA[nota]}
      </p>

      {nota > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-center text-[14px] font-extrabold">{tituloMotivos(nota)}</p>
          <p className="text-center text-[12px] text-muted">Toque para marcar (opcional)</p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">
            {motivosDaNota(nota).map((m) => {
              const ativo = motivos.includes(m.slug);
              return (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => alternar(m.slug)}
                  aria-pressed={ativo}
                  className={`min-h-10 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    ativo ? "bg-text text-white" : "bg-surface-alt text-text hover:bg-border"
                  }`}
                >
                  {m.emoji} {m.rotulo}
                </button>
              );
            })}
          </div>

          {!mensagem ? (
            <button type="button" onClick={() => setMensagem(true)} className="mx-auto mt-3 block text-[13px] font-semibold text-accent-dark underline">
              + Escrever uma mensagem (opcional)
            </button>
          ) : (
            <textarea
              name="comentario"
              placeholder="Escreva algo para o profissional (opcional). Sua empresa não aparece."
              rows={3}
              maxLength={500}
              className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-[13.5px]"
              autoFocus
            />
          )}
        </div>
      )}

      {state?.error && <p className="mt-2 text-center text-[12px] font-semibold text-accent-dark">{state.error}</p>}
      <button type="submit" disabled={pending || nota === 0} className={`${buttonClass("primary", "lg")} mt-4 w-full justify-center`}>
        {pending ? "Enviando..." : "Enviar avaliação"}
      </button>
      <p className="mt-2 text-center text-[11.5px] text-muted">A avaliação é anônima: o profissional vê a nota e a mensagem, mas não vê qual empresa avaliou.</p>
    </form>
  );
}
