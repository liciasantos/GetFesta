import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { getSession } from "@/lib/auth";
import { vapidPublicKey } from "@/lib/push";
import AtivarNotificacoes from "@/components/app/AtivarNotificacoes";
import { BotaoInstalar, BotaoIrNotificacoes, DicaIosRodape, PassoAPasso } from "@/components/app/InstalarApp";

export const metadata: Metadata = {
  title: "Baixar o app da GetFesta (Android, iPhone e computador)",
  description:
    "Instale a GetFesta no celular em segundos, sem Play Store nem App Store, e receba avisos de vagas, pedidos de orçamento e candidatos na hora.",
  alternates: { canonical: "/baixar-app" },
};

const AVISOS = {
  profissional: ["Vaga nova da sua função na sua região", "Quando uma empresa escolher você", "Lembrete na véspera do evento"],
  empresa: ["Pedido de orçamento novo da sua categoria", "Candidato novo nas suas vagas", "Desistência e lembrete na véspera"],
};

const VANTAGENS = [
  { icone: "⚡", titulo: "Abre na hora", texto: "Leve, sem ocupar a memória do celular, e sempre na versão mais nova, sem atualizar nada." },
  { icone: "🔔", titulo: "Avisos na hora", texto: "Vaga nova, pedido de orçamento, candidato: você fica sabendo antes de todo mundo." },
  { icone: "🔒", titulo: "Seguro", texto: "É o próprio site oficial da GetFesta, com conexão segura. Seu login continua o mesmo." },
  { icone: "🆓", titulo: "Grátis", texto: "Sem Play Store, sem App Store e sem custo. Dá para desinstalar quando quiser." },
];

const PERGUNTAS = [
  {
    p: "Por que não precisa da Play Store ou da App Store?",
    r: "O app da GetFesta usa a tecnologia PWA, um padrão aceito pelo Google (Android e Chrome) e pela Apple (iPhone e Safari). Ele é instalado direto do site oficial, ocupa quase nada e se atualiza sozinho.",
  },
  {
    p: "Como recebo notificações no iPhone?",
    r: "No iPhone e no iPad com iOS 16.4 ou mais novo, a Apple libera as notificações depois que você adiciona a GetFesta à Tela de Início pelo Safari e abre pelo ícone criado. Abrindo pelo ícone, volte a esta página e toque em Ativar notificações.",
  },
  {
    p: "Abri pelo link do Instagram ou do WhatsApp e não aparece a opção de instalar. E agora?",
    r: "Os navegadores de dentro das redes sociais escondem a instalação. Toque nos 3 pontinhos e escolha “Abrir no Safari” (iPhone) ou “Abrir no Chrome” (Android), ou copie o link desta página e cole no navegador.",
  },
  {
    p: "Minha conta funciona dentro do app?",
    r: "Sim. É a mesma GetFesta: seu login, seus pedidos, suas vagas e seu painel funcionam do mesmo jeito.",
  },
  {
    p: "Como paro de receber as notificações?",
    r: "Volte a esta página e toque em Desativar, ou desligue nos ajustes de notificações do celular. Para remover o app, segure o ícone e escolha remover, como qualquer outro app.",
  },
];

export default async function BaixarAppPage() {
  const [session, h] = await Promise.all([getSession(), headers()]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "www.getfesta.com.br";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const link = `${proto}://${host}/baixar-app`;
  const qrSvg = await QRCode.toString(link, { type: "svg", margin: 0, color: { dark: "#1f2933", light: "#ffffff" } });

  return (
    <div className="pb-24">
      {/* TOPO */}
      <section className="bg-[#1f2933] px-6 pb-14 pt-12 text-white sm:pb-20 sm:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#ff9a7f]">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              App oficial · Android, iPhone e computador
            </p>
            <h1 className="mt-4 font-display text-[34px] font-extrabold leading-[1.08] sm:text-[48px]">
              Leve a <span className="text-accent">GetFesta</span> na tela do seu celular
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/75 sm:text-[17px]">
              Vagas, pedidos de orçamento e candidatos chegando como notificação, com um toque para abrir. Direto da tela de
              início, como um app.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <BotaoInstalar />
              <BotaoIrNotificacoes />
            </div>
            <p className="mt-4 text-[12.5px] text-white/55">Sem Play Store nem App Store · Grátis · Sempre atualizado</p>
          </div>

          {/* celular ilustrativo */}
          <div className="mx-auto w-full max-w-[300px]" aria-hidden="true">
            <div className="rounded-[44px] border border-white/15 bg-gradient-to-b from-[#2b3743] to-[#151c23] p-3 shadow-2xl">
              <div className="rounded-[34px] bg-gradient-to-b from-[#3a2a3f] via-[#26303b] to-[#1a2129] px-4 pb-8 pt-4">
                <div className="flex justify-between px-2 text-[11px] font-semibold text-white/80">
                  <span>19:42</span>
                  <span>5G · 100%</span>
                </div>
                <div className="mt-6 rounded-2xl bg-white/90 p-3 text-text shadow-lg backdrop-blur">
                  <div className="flex items-center gap-2 text-[11px] text-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/icons/icon-192.png" alt="" className="h-5 w-5 rounded-md" />
                    <b className="text-text">GetFesta</b>
                    <span className="ml-auto">agora</span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-bold leading-snug">📣 Nova vaga para você</p>
                  <p className="text-[12.5px] leading-snug text-muted">Garçom · Buffet Alegria · 13/12 às 19h · Niterói</p>
                </div>
                <div className="mt-8 grid grid-cols-4 gap-4 px-1">
                  {Array.from({ length: 11 }).map((_, i) => (
                    <span key={i} className="aspect-square rounded-[14px] bg-white/10" />
                  ))}
                  <span className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/icons/icon-192.png" alt="" className="aspect-square w-full rounded-[14px] ring-2 ring-accent/70" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10.5px] font-bold text-white">
                      1
                    </span>
                    <span className="mt-1 block text-center text-[9.5px] text-white/85">GetFesta</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PASSO A PASSO */}
      <section id="como-instalar" className="scroll-mt-20 px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent-dark">Passo a passo</p>
          <h2 className="mt-2 font-display text-[26px] font-extrabold sm:text-[32px]">Como instalar no seu aparelho</h2>
          <div className="mt-6">
            <PassoAPasso link={link} qrCode={<div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />} />
          </div>
        </div>
      </section>

      {/* NOTIFICAÇÕES */}
      <section id="notificacoes" className="scroll-mt-20 border-y border-border bg-surface-alt/60 px-6 py-14 sm:py-16">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_minmax(0,400px)] lg:items-start">
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent-dark">Notificações</p>
            <h2 className="mt-2 font-display text-[26px] font-extrabold sm:text-[32px]">Fique sabendo na hora</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
              Quem responde primeiro sai na frente. Com as notificações ativas, a GetFesta avisa você assim que algo
              acontece na sua conta:
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {(["profissional", "empresa"] as const).map((tipo) => (
                <div key={tipo} className="rounded-2xl border border-border bg-surface p-4">
                  <h3 className="text-[12px] font-bold uppercase tracking-wide text-muted">
                    {tipo === "profissional" ? "Para profissionais" : "Para empresas"}
                  </h3>
                  <ul className="mt-2 flex flex-col gap-1.5 text-[14px]">
                    {AVISOS[tipo].map((a) => (
                      <li key={a} className="flex gap-2">
                        <span className="text-ok" aria-hidden="true">✓</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <AtivarNotificacoes chavePublica={vapidPublicKey()} logado={!!session} />
        </div>
      </section>

      {/* VANTAGENS */}
      <section className="px-6 py-14 sm:py-16">
        <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VANTAGENS.map((v) => (
            <div key={v.titulo} className="rounded-2xl border border-border bg-surface p-5">
              <span className="text-[26px]" aria-hidden="true">
                {v.icone}
              </span>
              <h3 className="mt-2 font-display text-[17px] font-extrabold">{v.titulo}</h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{v.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PERGUNTAS */}
      <section className="px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-[24px] font-extrabold sm:text-[28px]">Dúvidas sobre o app</h2>
          <div className="mt-5 flex flex-col gap-2.5">
            {PERGUNTAS.map((q) => (
              <details key={q.p} className="group rounded-xl border border-border bg-surface px-4 py-3.5 open:pb-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
                  {q.p}
                  <span className="shrink-0 text-muted transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <DicaIosRodape />
    </div>
  );
}
