import Image from "next/image";
import Link from "next/link";
import RevealObserver from "@/components/RevealObserver";
import { Icon } from "@/components/Icon";
import { getSession } from "@/lib/auth";
import { buttonClass, Badge } from "@/components/ui";
import {
  getConfiguracoesSite,
  CONFIG_PROFISSIONAIS_HERO_BG,
  CONFIG_PROFISSIONAIS_HERO_IMAGEM,
  CONFIG_PROFISSIONAIS_HERO_TITULO,
  CONFIG_PROFISSIONAIS_HERO_SUBTITULO,
} from "@/lib/data/config";
import BgImage from "@/components/BgImage";
import ComoFuncionaProfissionalReels from "@/components/ComoFuncionaProfissionalReels";

/** Funções que as empresas de festa contratam como freela (fotos em public/profissionais). */
const FREELAS = [
  { funcao: "Chef de cozinha", detalhe: "Freela de buffets e cozinhas de evento", foto: "/profissionais/chef-de-cozinha.webp", alt: "Chef de cozinha sorrindo, finalizando pratos em um buffet de festa" },
  { funcao: "Garçom e garçonete", detalhe: "Freela de festas, casamentos e eventos", foto: "/profissionais/garcom.webp", alt: "Garçom sorrindo servindo canapés e bebidas em uma festa" },
  { funcao: "Copeira", detalhe: "Freela de buffets e salões de festa", foto: "/profissionais/copeira.webp", alt: "Copeira organizando taças e doces na mesa de uma festa" },
  { funcao: "Animador e recreador", detalhe: "Freela de festas infantis", foto: "/profissionais/animadora.webp", alt: "Animadora de festa infantil brincando com um grupo de crianças" },
  { funcao: "Monitor de infláveis", detalhe: "Freela de brinquedos e festas", foto: "/profissionais/monitor-de-inflaveis.webp", alt: "Monitor ajudando crianças em um pula-pula inflável" },
  { funcao: "Pintura facial", detalhe: "Freela de festas infantis", foto: "/profissionais/pintura-facial.webp", alt: "Profissional de pintura facial pintando o rosto de uma criança" },
];

export default async function ProfissionaisPage() {
  const [session, config] = await Promise.all([getSession(), getConfiguracoesSite()]);
  const profissionalLogado = session?.tipo === "profissional";
  const heroImagem = config[CONFIG_PROFISSIONAIS_HERO_IMAGEM];

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden" style={{ backgroundColor: config[CONFIG_PROFISSIONAIS_HERO_BG] }}>
        {heroImagem && (
          <>
            <BgImage src={heroImagem} className="object-cover opacity-40" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-accent/25 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-4xl px-6 pt-20 pb-16 text-center sm:pt-28 sm:pb-24">
          <h2 className="section-kicker justify-center">Para profissionais</h2>
          <h1 className="mt-4 font-display text-[30px] font-extrabold leading-[1.15] text-white sm:text-[42px]">
            {config[CONFIG_PROFISSIONAIS_HERO_TITULO]}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15.5px] leading-relaxed text-white/85 sm:text-[17px]">
            {config[CONFIG_PROFISSIONAIS_HERO_SUBTITULO]}
          </p>
          <div className="mt-7">
            <Link href={profissionalLogado ? "/perfil-profissional" : "/cadastro/profissional"} className={buttonClass("primary", "lg")}>
              {profissionalLogado ? "Ir para meu catálogo" : "Criar meu catálogo"}
            </Link>
          </div>
        </div>
      </section>

      {/* VANTAGEM PIONEIROS */}
      <section className="border-b border-border bg-[#fff3d6] px-6 py-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2 text-center">
          <Badge tone="ad"><Icon name="sparkles" className="h-3 w-3" /> Vantagem para os pioneiros</Badge>
          <p className="max-w-2xl text-[14.5px] font-semibold leading-relaxed text-[#5c4a10]">
            Garanta 1 ano de plano Light grátis! Os 20 primeiros profissionais a criarem um perfil liberam recursos
            premium sem custo, incluindo 6 fotos no catálogo e envio de portfólio em PDF.
          </p>
        </div>
      </section>

      {/* QUEM TRABALHA PELA GETFESTA - funções que as empresas contratam como freela */}
      <section className="reveal border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="section-kicker">Quem faz a festa acontecer</span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Freelas que buffets e empresas de festa contratam</h2>
          <p className="mt-1.5 max-w-2xl text-[13.5px] text-muted">
            Chef, garçom, copeira, animador, monitor de infláveis, pintura facial e muito mais. A empresa publica a vaga, você se candidata e fecha o job, por dia, sem vínculo fixo.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {FREELAS.map((f) => (
              <li key={f.funcao} className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-alt">
                <Image src={f.foto} alt={f.alt} fill sizes="(min-width: 1024px) 384px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 pt-12 text-white">
                  <p className="font-display text-[16px] font-extrabold leading-tight sm:text-[18px]">{f.funcao}</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/85">{f.detalhe}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 text-center">
            <Link href="/cadastro/profissional" className={buttonClass("primary")}>
              Quero pegar freelas
            </Link>
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA — versão animada estilo Reels/Stories, mesmo padrão
          da home (ver components/ComoFuncionaReels.tsx), com conteúdo
          específico pro profissional em vez do fluxo do cliente. */}
      <section className="reveal border-b border-border bg-surface-alt/60 px-6 py-16 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          <div className="max-w-md text-center lg:text-left">
            <span className="section-kicker justify-center lg:justify-start">Como funciona, em 1 minuto</span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Veja como é conseguir freelas pela GetFesta</h2>
            <p className="mt-1.5 text-[13.5px] text-muted">
              Monte seu catálogo, apareça pras empresas certas e feche o job direto no WhatsApp.
            </p>
          </div>
          <ComoFuncionaProfissionalReels />
        </div>
      </section>

      {/* COMO FUNCIONA — detalhamento em passos */}
      <section className="reveal mx-auto max-w-5xl px-6 py-16 sm:py-20">
        <span className="section-kicker">Passo a passo</span>
        <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Do catálogo ao primeiro job</h2>
        <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-4">
          <PassoCard n="1" titulo="Monte seu catálogo" texto="Fotos, funções que você exerce e, se quiser, medidas pra personagem." />
          <PassoCard n="2" titulo="Marque sua agenda" texto="Bloqueie dias inteiros ou só um horário específico — você controla." />
          <PassoCard n="3" titulo="Empresas te encontram" texto="Só empresas autenticadas veem seu perfil — nunca aparece pra cliente final." />
          <PassoCard n="4" titulo="Feche pelo WhatsApp" texto="Candidate-se a vagas ou seja contatado direto, sem intermediação." />
        </div>
      </section>

      {/* AGENDA — mockup visual simples */}
      <section className="reveal border-t border-border bg-surface-alt px-6 py-16 sm:py-20">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 sm:grid-cols-2">
          <div>
            <span className="section-kicker">Sua agenda, do seu jeito</span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-[26px]">Bloqueie o dia inteiro ou só um horário</h2>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
              Sem depender de sincronizar com nenhum app externo — o calendário é próprio da GetFesta, simples de
              usar direto do celular.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card-hover">
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 28 }, (_, i) => {
                const bloqueadoTotal = [3, 4, 5, 17].includes(i);
                const bloqueadoParcial = [10, 18, 23].includes(i);
                return (
                  <div
                    key={i}
                    className={`flex aspect-square items-center justify-center rounded-md text-[10.5px] font-bold ${
                      bloqueadoTotal
                        ? "bg-accent-strong text-white"
                        : bloqueadoParcial
                          ? "border border-accent-soft-2 bg-accent-soft text-accent-dark"
                          : "border border-border text-muted-2"
                    }`}
                  >
                    {i + 1}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-accent" /> Dia inteiro indisponível
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-accent-soft-2 bg-accent-soft" /> Horário específico
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* POR QUE VALE A PENA */}
      <section className="reveal border-t border-border bg-text">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center sm:py-20">
          <h2 className="section-kicker justify-center">Por que vale a pena</h2>
          <p className="mt-4 font-display text-[22px] font-bold leading-snug text-white sm:text-[28px]">
            Empresas te encontram pelo que você mostra — suas fotos, seu portfólio e sua agenda já filtram quem entra
            em contato de verdade.
          </p>
          <p className="mt-4 text-[13.5px] text-white/60">
            Nada de mandar currículo pra todo mundo: seu perfil trabalha por você.
          </p>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="reveal mx-auto max-w-5xl px-6 py-16 text-center sm:py-20">
        <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Bora colocar seu talento em destaque?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={profissionalLogado ? "/perfil-profissional" : "/cadastro/profissional"} className={buttonClass("primary", "lg")}>
            {profissionalLogado ? "Ir para meu catálogo" : "Criar meu catálogo"}
          </Link>
        </div>
      </section>
    </div>
  );
}

function PassoCard({ n, titulo, texto }: { n: string; titulo: string; texto: string }) {
  return (
    <div>
      <div className="font-display text-3xl font-extrabold text-accent-dark">{n}</div>
      <h3 className="mt-2 text-[14px] font-bold">{titulo}</h3>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{texto}</p>
      <RevealObserver />
    </div>
  );
}
