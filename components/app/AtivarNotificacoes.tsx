"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { cancelarPush, enviarPushTeste, inscreverPush } from "@/lib/actions/push";
import { toast } from "@/lib/toast";
import { buttonClass } from "@/components/ui";
import { usePlataforma } from "./usePlataforma";

type Estado = "carregando" | "sem_suporte" | "ios_instalar" | "bloqueado" | "ativo" | "inativo";

function chaveParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const bin = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function inscricaoAtual(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Bloco "Ativar notificações" da página /baixar-app: pede a permissão, inscreve
 * este aparelho e liga a inscrição à conta logada. */
export default function AtivarNotificacoes({ chavePublica, logado }: { chavePublica: string | null; logado: boolean }) {
  const plat = usePlataforma();
  const [estado, setEstado] = useState<Estado>("carregando");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!plat.so) return;
    let vivo = true;
    (async () => {
      let e: Estado;
      const suporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!suporta) e = plat.so === "ios" && !plat.instalado ? "ios_instalar" : "sem_suporte";
      else if (Notification.permission === "denied") e = "bloqueado";
      else {
        const sub = Notification.permission === "granted" ? await inscricaoAtual().catch(() => null) : null;
        e = sub ? "ativo" : "inativo";
        // religa a inscrição à conta logada agora (troca de conta no mesmo aparelho)
        if (sub && logado) inscreverPush(sub.toJSON(), navigator.userAgent).catch(() => {});
      }
      if (vivo) setEstado(e);
    })();
    return () => {
      vivo = false;
    };
  }, [plat.so, plat.instalado, logado]);

  function ativar() {
    startTransition(async () => {
      try {
        if (!chavePublica) throw new Error("As notificações ainda não estão disponíveis.");
        const permissao = await Notification.requestPermission();
        if (permissao !== "granted") {
          setEstado(permissao === "denied" ? "bloqueado" : "inativo");
          return;
        }
        let reg = await navigator.serviceWorker.getRegistration("/");
        if (!reg) reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chavePublica) }));
        const r = await inscreverPush(sub.toJSON(), navigator.userAgent);
        if ("error" in r) throw new Error(r.error);
        setEstado("ativo");
        toast("Notificações ativadas neste aparelho");
        await enviarPushTeste();
      } catch (err) {
        toast((err as Error).message || "Não foi possível ativar agora.", "erro");
      }
    });
  }

  function testar() {
    startTransition(async () => {
      const r = await enviarPushTeste();
      toast("error" in r ? r.error : "Notificação de teste enviada", "error" in r ? "erro" : "sucesso");
    });
  }

  function desativar() {
    startTransition(async () => {
      const sub = await inscricaoAtual().catch(() => null);
      if (sub) {
        await cancelarPush(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
      }
      setEstado("inativo");
      toast("Notificações desativadas neste aparelho");
    });
  }

  const caixa = "rounded-2xl border border-border bg-surface p-5 sm:p-6";

  if (estado === "carregando") return <div className={`${caixa} h-[148px] animate-pulse`} aria-hidden="true" />;

  if (estado === "ios_instalar") {
    return (
      <div className={caixa}>
        <Status cor="gold">Instale o app primeiro</Status>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          No iPhone, a Apple só libera notificações para o app instalado. Adicione a GetFesta à Tela de Início (passo a passo
          acima), <b className="text-text">abra pelo ícone</b> e volte aqui para ativar.
        </p>
      </div>
    );
  }

  if (estado === "sem_suporte") {
    return (
      <div className={caixa}>
        <Status cor="muted">Navegador sem notificações</Status>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          Este navegador não aceita notificações. Abra a GetFesta no Chrome (Android e computador) ou no Safari (iPhone).
        </p>
      </div>
    );
  }

  if (!logado) {
    return (
      <div className={caixa}>
        <Status cor="muted">Entre para ativar</Status>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          Os avisos são da sua conta (vagas, pedidos, candidatos). Entre e volte a esta página para ativar.
        </p>
        <Link href="/entrar" className={`${buttonClass("primary")} mt-4`}>
          Entrar na minha conta
        </Link>
      </div>
    );
  }

  if (estado === "bloqueado") {
    return (
      <div className={caixa}>
        <Status cor="danger">Bloqueadas neste navegador</Status>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          <b className="text-text">Como desbloquear:</b> toque no cadeado (ou nos ajustes) ao lado do endereço do site →
          Permissões → Notificações → Permitir. Depois recarregue esta página. No app do iPhone: Ajustes → Notificações →
          GetFesta.
        </p>
      </div>
    );
  }

  if (estado === "ativo") {
    return (
      <div className={caixa}>
        <Status cor="ok">Ativas neste aparelho</Status>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">Pronto! Você vai receber os avisos da sua conta aqui.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={testar} disabled={pending} className={buttonClass("secondary")}>
            Enviar um teste
          </button>
          <button type="button" onClick={desativar} disabled={pending} className={buttonClass("ghost")}>
            Desativar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={caixa}>
      <Status cor="muted">Desativadas</Status>
      <p className="mt-3 text-[14px] leading-relaxed text-muted">
        Ative com 1 toque e confirme em <b className="text-text">Permitir</b>. Dá para desativar quando quiser.
      </p>
      <button type="button" onClick={ativar} disabled={pending || !chavePublica} className={`${buttonClass("primary", "lg")} mt-4`}>
        {pending ? "Ativando…" : "🔔 Ativar notificações"}
      </button>
    </div>
  );
}

function Status({ cor, children }: { cor: "ok" | "danger" | "gold" | "muted"; children: React.ReactNode }) {
  const cores = {
    ok: "bg-ok-soft text-ok",
    danger: "bg-danger-soft text-danger-dark",
    gold: "bg-gold-soft text-note-text",
    muted: "bg-surface-alt text-muted",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold ${cores[cor]}`}>
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
