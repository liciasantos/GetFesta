import type { ReactNode } from "react";

/** Aviso na área logada pra quem ainda não tem foto/logo: sem ela o perfil não recebe
 * o selo de verificado. `acao` é o botão/link que leva pra onde enviar a imagem. */
export default function AlertaSemFoto({ tipo, acao }: { tipo: "empresa" | "profissional"; acao: ReactNode }) {
  const empresa = tipo === "empresa";
  return (
    <div role="alert" className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-note-border bg-note-bg p-4 text-note-text">
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70 text-[20px]">
        📷
      </span>
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-[14px] font-extrabold">
          {empresa ? "Falta a logo da sua empresa" : "Falta a sua foto de perfil"}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug">
          {empresa
            ? "Empresas sem logo não recebem o selo de verificado e passam menos confiança para os clientes. Leva 1 minuto para adicionar."
            : "Profissionais sem foto não recebem o selo de verificado e passam menos confiança para as empresas. Leva 1 minuto para adicionar."}
        </p>
      </div>
      <div className="shrink-0">{acao}</div>
    </div>
  );
}
