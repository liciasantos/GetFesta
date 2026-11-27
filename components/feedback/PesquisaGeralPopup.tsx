"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { enviarPesquisaGeral, type FeedbackState } from "@/lib/actions/feedback";
import { perguntaPorNotaNps } from "@/lib/feedback";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { dispositivoAtual } from "@/components/feedback/dispositivo";

/** Telas em que a pessoa está no meio de uma tarefa (cadastro, login,
 * publicar, editar): o pop-up não abre ali. */
const FORA = [
  /^\/admin/,
  /^\/baixar-app/,
  /^\/offline/,
  /^\/cadastro/,
  /^\/completar-cadastro/,
  /^\/entrar/,
  /^\/esqueci-senha/,
  /^\/redefinir-senha/,
  /^\/publicar-pedido/,
  /^\/feedback/,
  /^\/contratar/,
  /^\/rsvp/,
  /^\/painel\/perfil/,
  /^\/meu-perfil/,
  /\/nova$/,
  /\/novo$/,
  /\/editar$/,
];

const ESPERA_MS = 5000;
/** "Responder depois" / X / Esc / clique fora: some por estes dias neste aparelho. */
const DIAS_ADIAR = 3;
const CHAVE_ADIADA = "gf_pesquisa_adiada_ate";

function adiadaAgora(): boolean {
  try {
    return Number(localStorage.getItem(CHAVE_ADIADA) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

/** Pop-up da pesquisa geral (ver PesquisaGeral.tsx). Pode ser fechado (X, Esc,
 * clique fora ou "Responder depois"): volta depois de alguns dias. A nota de 0
 * a 10 é a única coisa exigida; comentário e sugestão são opcionais. */
export default function PesquisaGeralPopup({ jaRespondeu }: { jaRespondeu: boolean }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [dispensada, setDispensada] = useState(false);
  const [etapa, setEtapa] = useState<1 | 2 | 3>(1);
  const [nota, setNota] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [desejo, setDesejo] = useState("");
  const [state, formAction, pending] = useActionState<FeedbackState, FormData>(enviarPesquisaGeral, undefined);
  const [, startTransition] = useTransition();
  const caixaRef = useRef<HTMLDivElement>(null);
  const fecharRef = useRef<() => void>(() => {});

  const bloqueada = FORA.some((r) => r.test(pathname));
  const respondida = !!state?.ok;

  // abre alguns segundos depois da página aparecer, e nunca por cima de outra
  // janela (ex.: convite do WhatsApp) - espera ela fechar
  useEffect(() => {
    if (jaRespondeu || bloqueada || aberto || dispensada || adiadaAgora()) return;
    let t = window.setTimeout(function tentar() {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        t = window.setTimeout(tentar, 2000);
        return;
      }
      setAberto(true);
    }, ESPERA_MS);
    return () => window.clearTimeout(t);
  }, [jaRespondeu, bloqueada, aberto, dispensada]);

  // trava a rolagem do fundo e mantém o foco dentro da janela
  useEffect(() => {
    if (!aberto) return;
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fecharRef.current();
        return;
      }
      if (e.key !== "Tab" || !caixaRef.current) return;
      const focaveis = caixaRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), textarea, a[href]");
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      } else if (!caixaRef.current.contains(document.activeElement)) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflowAntes;
      window.removeEventListener("keydown", onKey);
    };
  }, [aberto]);

  // foco no começo de cada etapa
  useEffect(() => {
    if (!aberto) return;
    const alvo = caixaRef.current?.querySelector<HTMLElement>("[data-foco]");
    alvo?.focus();
  }, [aberto, etapa, respondida]);

  /** Fecha sem responder: adia por alguns dias. Depois de responder, só fecha. */
  function fechar() {
    if (!respondida) {
      try {
        localStorage.setItem(CHAVE_ADIADA, String(Date.now() + DIAS_ADIAR * 24 * 60 * 60 * 1000));
      } catch {}
    }
    setDispensada(true);
    setAberto(false);
  }

  useEffect(() => {
    fecharRef.current = fechar;
  });

  if (!aberto || (jaRespondeu && !respondida)) return null;

  function enviar() {
    if (nota === null) return;
    const fd = new FormData();
    fd.set("nota", String(nota));
    fd.set("mensagem", mensagem);
    fd.set("desejo", desejo);
    fd.set("pagina", window.location.pathname);
    fd.set("dispositivo", dispositivoAtual());
    startTransition(() => formAction(fd));
  }

  const selo = "self-start rounded-full bg-accent-soft px-3 py-1 text-[12px] font-bold text-accent-dark";
  const campo =
    "w-full resize-none rounded-xl border border-border-strong bg-surface px-3.5 py-3 text-[16px] leading-relaxed focus:border-accent focus:outline-none sm:text-[14.5px]";

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-text/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) fechar();
      }}
    >
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pesquisa-titulo"
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[540px] overflow-y-auto rounded-[20px] bg-surface px-5 pb-5 pt-6 shadow-[0_24px_60px_rgba(31,41,51,0.28)] motion-safe:animate-[subir_220ms_ease-out] sm:px-9 sm:pb-7 sm:pt-9"
      >
        <button
          type="button"
          onClick={fechar}
          disabled={pending}
          aria-label={respondida ? "Fechar" : "Fechar e responder depois"}
          className="absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-text sm:right-4 sm:top-4"
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
        {respondida ? (
          <div className="flex flex-col items-center gap-3 py-1 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-soft text-ok">
              <Icon name="check" className="h-7 w-7" />
            </span>
            <h2 id="pesquisa-titulo" className="font-display text-[22px] font-extrabold sm:text-[24px]">
              Obrigado pela resposta!
            </h2>
            <p className="text-[14.5px] leading-relaxed text-muted">
              Ela já chegou para a nossa equipe. Sempre que quiser contar mais, use “Enviar feedback” no menu da sua conta.
            </p>
            <button type="button" data-foco onClick={fechar} className={`${buttonClass("primary")} mt-2 w-full sm:w-auto`}>
              Continuar navegando
            </button>
          </div>
        ) : etapa === 1 ? (
          <div className="flex flex-col gap-4 sm:gap-5">
            <span className={selo}>Pesquisa rápida · etapa 1 de 3</span>
            <div className="flex flex-col gap-1.5">
              <h2 id="pesquisa-titulo" className="font-display text-[21px] font-extrabold leading-tight sm:text-[24px]">
                Como está sendo sua experiência na GetFesta?
              </h2>
              <p className="text-[14px] leading-relaxed text-muted sm:text-[14.5px]">
                Leva menos de 1 minuto. Sua resposta vai direto para a nossa equipe e ajuda a melhorar o site para você.
              </p>
            </div>
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-[14.5px] font-bold leading-snug sm:text-[15px]">
                De 0 a 10, quanto você indicaria a GetFesta para um amigo ou colega?
              </legend>
              <div role="radiogroup" aria-label="Nota de 0 a 10" className="grid grid-cols-6 gap-2 sm:grid-cols-11 sm:gap-1.5">
                {Array.from({ length: 11 }, (_, n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={nota === n}
                    data-foco={n === 0 ? true : undefined}
                    onClick={() => setNota(n)}
                    className={`h-12 rounded-xl border text-[16px] transition-colors sm:h-11 sm:rounded-[10px] sm:text-[15px] ${
                      nota === n
                        ? "border-accent bg-accent font-bold text-white"
                        : "border-border-strong bg-surface font-semibold text-text hover:border-accent hover:bg-accent-soft"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[12px] font-semibold text-muted">
                <span>0 = nada provável</span>
                <span>10 = muito provável</span>
              </div>
            </fieldset>
            <button type="button" disabled={nota === null} onClick={() => setEtapa(2)} className={`${buttonClass("primary")} w-full disabled:opacity-100 disabled:bg-surface-alt disabled:text-muted`}>
              {nota === null ? "Escolha uma nota para continuar" : "Continuar"}
            </button>
            <button type="button" onClick={fechar} className="-mt-1 self-center px-3 py-1.5 text-[13.5px] font-semibold text-muted underline-offset-2 hover:text-text hover:underline">
              Responder depois
            </button>
          </div>
        ) : etapa === 2 ? (
          <div className="flex flex-col gap-4">
            <span className={selo}>Etapa 2 de 3 · sua nota: {nota}</span>
            <label htmlFor="pesquisa-mensagem" id="pesquisa-titulo" className="font-display text-[20px] font-extrabold leading-snug sm:text-[22px]">
              {perguntaPorNotaNps(nota ?? 10)}
            </label>
            <div className="flex flex-col gap-1.5">
              <textarea
                id="pesquisa-mensagem"
                data-foco
                rows={4}
                maxLength={3000}
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Escreva aqui, se quiser…"
                className={campo}
              />
              <span className="text-[12.5px] text-muted">Opcional</span>
            </div>
            <div className="flex gap-2.5">
              <button type="button" onClick={() => setEtapa(1)} className={buttonClass("secondary")}>
                Voltar
              </button>
              <button type="button" onClick={() => setEtapa(3)} className={`${buttonClass("primary")} flex-1`}>
                {mensagem.trim() ? "Continuar" : "Pular"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <span className={selo}>Etapa 3 de 3 · última</span>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pesquisa-desejo" id="pesquisa-titulo" className="font-display text-[20px] font-extrabold leading-snug sm:text-[22px]">
                O que você gostaria que a GetFesta tivesse?
              </label>
              <p className="text-[14px] leading-relaxed text-muted">
                Uma funcionalidade, um serviço ou algo que facilitaria a sua rotina. A gente lê todas as ideias.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <textarea
                id="pesquisa-desejo"
                data-foco
                rows={4}
                maxLength={3000}
                value={desejo}
                onChange={(e) => setDesejo(e.target.value)}
                placeholder="Escreva sua ideia, se quiser…"
                className={campo}
              />
              <span className="text-[12.5px] text-muted">Opcional</span>
            </div>
            {state?.error && <p className="text-[13px] font-semibold text-danger-dark">{state.error}</p>}
            <div className="flex gap-2.5">
              <button type="button" onClick={() => setEtapa(2)} disabled={pending} className={buttonClass("secondary")}>
                Voltar
              </button>
              <button type="button" onClick={enviar} disabled={pending} className={`${buttonClass("primary")} flex-1`}>
                {pending ? "Enviando..." : "Enviar resposta"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
