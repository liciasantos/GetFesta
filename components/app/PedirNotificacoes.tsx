"use client";

import { useEffect, useState, useTransition } from "react";
import { enviarPushTeste, inscreverPush } from "@/lib/actions/push";
import { inscreverAparelho, inscricaoPushAtual, pushSuportado } from "@/lib/push-client";
import { toast } from "@/lib/toast";
import { usePlataforma } from "./usePlataforma";

const CHAVE_DISPENSA = "gf-push-dispensado";
const DIAS_SEM_INSISTIR = 14;

/** Aviso dentro do app instalado (PWA): "Receber avisos no celular?". Só
 * aparece para quem está logado, abriu pelo ícone do app, o aparelho aceita
 * notificações e a pessoa ainda não decidiu. Nada é ativado sozinho: a
 * permissão só é pedida quando a pessoa toca em "Ativar". */
export default function PedirNotificacoes({ chavePublica, logado }: { chavePublica: string | null; logado: boolean }) {
  const plat = usePlataforma();
  const [visivel, setVisivel] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!logado || !chavePublica || !plat.instalado || !pushSuportado()) return;
    if (Notification.permission !== "default") return;
    const dispensadoEm = Number(localStorage.getItem(CHAVE_DISPENSA) ?? 0);
    if (dispensadoEm && Date.now() - dispensadoEm < DIAS_SEM_INSISTIR * 86_400_000) return;
    let vivo = true;
    inscricaoPushAtual()
      .then((sub) => {
        if (vivo && !sub) setVisivel(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [logado, chavePublica, plat.instalado]);

  if (!visivel) return null;

  function dispensar() {
    localStorage.setItem(CHAVE_DISPENSA, String(Date.now()));
    setVisivel(false);
  }

  function ativar() {
    startTransition(async () => {
      try {
        const sub = await inscreverAparelho(chavePublica!);
        if (!sub) {
          // bloqueou ou fechou a janela do sistema: não insiste
          dispensar();
          return;
        }
        const r = await inscreverPush(sub.toJSON(), navigator.userAgent);
        if ("error" in r) throw new Error(r.error);
        setVisivel(false);
        toast("Notificações ativadas neste aparelho");
        await enviarPushTeste();
      } catch (err) {
        toast((err as Error).message || "Não foi possível ativar agora.", "erro");
      }
    });
  }

  return (
    <div
      role="dialog"
      aria-label="Ativar notificações"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md rounded-2xl border border-border bg-surface p-4 shadow-card lg:bottom-6"
    >
      <p className="font-display text-[15px] font-extrabold">🔔 Receber avisos no celular?</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        Pedidos, candidatos e vagas novas chegam como notificação, mesmo com o app fechado. Você pode desativar quando quiser.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={ativar}
          disabled={pending}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-accent-strong px-4 text-[14px] font-bold text-white hover:bg-accent-dark disabled:opacity-60"
        >
          {pending ? "Ativando…" : "Ativar notificações"}
        </button>
        <button
          type="button"
          onClick={dispensar}
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-[14px] font-semibold text-muted hover:bg-surface-alt"
        >
          Agora não
        </button>
      </div>
    </div>
  );
}
