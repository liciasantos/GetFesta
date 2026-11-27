"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { toast } from "@/lib/toast";
import { pedirInstalacao, usePlataforma } from "./usePlataforma";

type Aba = "android" | "ios" | "desktop";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "android", rotulo: "Android" },
  { id: "ios", rotulo: "iPhone / iPad" },
  { id: "desktop", rotulo: "Computador" },
];

/** Ícone "Compartilhar" do Safari (quadrado com seta para cima). */
export function IconeCompartilhar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
    </svg>
  );
}

function rolarPara(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Botão principal do topo: instala com 1 toque quando o navegador deixa;
 * senão leva ao passo a passo do aparelho. */
export function BotaoInstalar() {
  const plat = usePlataforma();

  if (plat.instalado) {
    return (
      <span className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-ok-soft px-5 text-[15px] font-bold text-ok">
        ✓ App instalado neste aparelho
      </span>
    );
  }

  async function clicar() {
    if (plat.podeInstalarDireto) {
      const ok = await pedirInstalacao();
      if (ok) toast("GetFesta instalada! Procure o ícone na sua tela.");
      return;
    }
    rolarPara("como-instalar");
  }

  const rotulo =
    plat.so === "desktop" ? (plat.podeInstalarDireto ? "Instalar no computador" : "Ver como instalar") : "Instalar no celular";

  return (
    <button type="button" onClick={clicar} className={`${buttonClass("primary", "lg")} min-h-12`}>
      <span aria-hidden="true">📲</span> {rotulo}
    </button>
  );
}

export function BotaoIrNotificacoes() {
  return (
    <button
      type="button"
      onClick={() => rolarPara("notificacoes")}
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-5 text-[15px] font-bold text-white hover:bg-white/10"
    >
      <span aria-hidden="true">🔔</span> Ativar notificações
    </button>
  );
}

function Passo({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3.5 rounded-2xl border border-border bg-surface p-4 sm:flex-col sm:p-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-[16px] font-extrabold text-accent-dark">
        {n}
      </span>
      <div>
        <h3 className="font-display text-[16px] font-extrabold leading-snug">{titulo}</h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

/** Abas Android / iPhone / Computador, já abrindo na do aparelho. */
export function PassoAPasso({ qrCode, link }: { qrCode: React.ReactNode; link: string }) {
  const plat = usePlataforma();
  const [escolhida, setEscolhida] = useState<Aba | null>(null);
  const aba: Aba = escolhida ?? plat.so ?? "android";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copiado");
    } catch {
      toast("Não deu para copiar. O link é " + link, "erro");
    }
  }

  return (
    <div>
      {plat.navegadorDeApp && (
        <p className="mb-5 rounded-xl border border-note-border bg-note-bg p-4 text-[13.5px] leading-relaxed text-note-text">
          <b>Você abriu pelo Instagram, Facebook ou outro app.</b> Esses navegadores escondem a opção de instalar. Toque nos 3
          pontinhos e escolha <b>Abrir no {plat.so === "ios" ? "Safari" : "Chrome"}</b>, ou copie o link e cole no navegador.
          <button type="button" onClick={copiar} className="mt-2 block font-bold underline">
            Copiar link desta página
          </button>
        </p>
      )}

      <div role="tablist" aria-label="Seu aparelho" className="flex gap-1 overflow-x-auto rounded-xl bg-surface-alt p-1">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`aba-${a.id}`}
            aria-selected={aba === a.id}
            aria-controls={`painel-${a.id}`}
            onClick={() => setEscolhida(a.id)}
            className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-2 sm:px-3 text-[13.5px] font-bold transition-colors ${
              aba === a.id ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text"
            }`}
          >
            {a.rotulo}
            {plat.so === a.id && (
              <span className="ml-1.5 hidden text-[11px] font-semibold text-accent-dark sm:inline">· seu aparelho</span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} className="mt-5">
        {aba === "android" && (
          <>
            {plat.so === "android" && plat.podeInstalarDireto && (
              <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-ok/30 bg-ok-soft p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] font-bold text-ok">Instalação direta disponível: é só 1 toque.</p>
                <BotaoInstalar />
              </div>
            )}
            <ol className="grid gap-3 sm:grid-cols-3">
              <Passo n={1} titulo="Abra o menu ⋮ do Chrome">
                Se a janela de instalação não abrir sozinha pelo botão, toque nos 3 pontinhos no canto de cima, à direita.
              </Passo>
              <Passo n={2} titulo="Toque em “Instalar app”">
                Pode aparecer como “Adicionar à tela inicial”. Confirme em <b>Instalar</b>.
              </Passo>
              <Passo n={3} titulo="Pronto! Ative os avisos">
                O ícone da GetFesta aparece na sua tela. Abra por ele e ative as notificações logo abaixo.
              </Passo>
            </ol>
          </>
        )}

        {aba === "ios" && (
          <>
            <p className="mb-5 flex gap-3 rounded-xl border border-info/25 bg-info-soft p-4 text-[13.5px] leading-relaxed text-info-dark">
              <span aria-hidden="true">🧭</span>
              <span>
                <b>No iPhone, a instalação é pelo Safari</b> (leva uns 15 segundos). Depois, abra a GetFesta pelo ícone criado
                para liberar as notificações.
                {plat.iosForaDoSafari && " Você está em outro navegador: copie o link e abra no Safari."}
              </span>
            </p>
            <ol className="grid gap-3 sm:grid-cols-3">
              <Passo n={1} titulo="Toque em Compartilhar">
                Na barra de baixo do Safari (no iPad, em cima), toque no quadrado com a seta para cima{" "}
                <IconeCompartilhar className="inline h-4 w-4 align-[-2px] text-info-dark" />.
              </Passo>
              <Passo n={2} titulo="“Adicionar à Tela de Início”">
                Role a lista de opções um pouco para baixo e toque em <b>Adicionar à Tela de Início</b>.
              </Passo>
              <Passo n={3} titulo="Confirme e abra pelo ícone">
                Toque em <b>Adicionar</b>, no canto de cima. Abra a GetFesta pelo ícone e ative as notificações.
              </Passo>
            </ol>
          </>
        )}

        {aba === "desktop" && (
          <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-center">
              <div className="h-[176px] w-[176px] rounded-lg bg-white p-2">{qrCode}</div>
              <p className="max-w-[220px] text-[13px] leading-relaxed text-muted">
                <b className="text-text">Aponte a câmera do celular</b> para abrir esta página e instalar lá.
              </p>
              <button type="button" onClick={copiar} className="text-[13px] font-bold text-accent-dark underline">
                Copiar link desta página
              </button>
            </div>
            <div>
              <h3 className="font-display text-[18px] font-extrabold">Instale também no computador</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">
                No Google Chrome ou no Microsoft Edge, a GetFesta vira um programa com janela própria e notificações do sistema.
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-[14px]">
                <li>✓ Clique em <b>Instalar no computador</b> ou no ícone de instalar, à direita da barra de endereço.</li>
                <li>✓ Confirme em <b>Instalar</b>.</li>
                <li>✓ Ative as notificações logo abaixo para receber os avisos no computador.</li>
              </ul>
              {plat.so === "desktop" && plat.podeInstalarDireto && (
                <div className="mt-4">
                  <BotaoInstalar />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Dica fixa no rodapé do Safari do iPhone, apontando para o botão
 * Compartilhar (que fica na barra de baixo). */
export function DicaIosRodape() {
  const plat = usePlataforma();
  const [fechada, setFechada] = useState(false);
  if (fechada || plat.so !== "ios" || plat.instalado || plat.iosForaDoSafari || plat.navegadorDeApp) return null;
  // fica acima da barra de ícones fixa do celular, quando ela existe
  const temBarra = !!document.querySelector("[data-barra-inferior]");
  return (
    <div
      className="fixed inset-x-0 z-[60] px-3"
      style={{ bottom: `calc(env(safe-area-inset-bottom) + ${temBarra ? 78 : 10}px)` }}
    >
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-[#1f2933] px-4 py-3 text-[13.5px] text-white shadow-lg">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
          <IconeCompartilhar className="h-5 w-5 text-[#4da3ff]" />
        </span>
        <span className="flex-1">
          Toque em <b>Compartilhar</b> aqui embaixo → <b>Adicionar à Tela de Início</b>
        </span>
        <button
          type="button"
          onClick={() => setFechada(true)}
          aria-label="Fechar dica"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"
        >
          ×
        </button>
      </div>
    </div>
  );
}
