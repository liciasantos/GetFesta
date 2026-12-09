import Link from "next/link";
import SocialIcons from "@/components/SocialIcons";
import { getConfiguracoesSite, CONFIG_SOCIAL_INSTAGRAM, CONFIG_SOCIAL_TIKTOK, CONFIG_SOCIAL_YOUTUBE } from "@/lib/data/config";

const COLUNAS = [
  {
    titulo: "Para clientes",
    links: [
      { label: "Como funciona", href: "/#como-funciona" },
      { label: "Calculadora de festa", href: "/clientes" },
      { label: "Produtos para sua festa", href: "/produtos" },
      { label: "Blog: dicas de festa", href: "/blog" },
      { label: "Buscar fornecedores", href: "/busca" },
      { label: "Ranking dos fornecedores", href: "/ranking" },
      { label: "Guilda GetFesta", href: "/moedas/duvidas" },
      { label: "Publicar pedido", href: "/publicar-pedido" },
    ],
  },
  {
    titulo: "Para empresas",
    links: [
      { label: "Saiba mais", href: "/empresas" },
      { label: "Cadastrar minha empresa", href: "/cadastro/empresa" },
      { label: "Entrar no painel", href: "/entrar?tipo=empresa" },
    ],
  },
  {
    titulo: "Para profissionais",
    links: [
      { label: "Saiba mais", href: "/profissionais" },
      { label: "Criar catálogo profissional", href: "/cadastro/profissional" },
      { label: "Entrar", href: "/entrar?tipo=profissional" },
    ],
  },
  {
    titulo: "Institucional",
    links: [
      { label: "Baixar o app", href: "/baixar-app" },
      { label: "Quem somos", href: "/quem-somos" },
      { label: "Contato", href: "/contato" },
      { label: "Enviar feedback", href: "/feedback" },
      { label: "Termos de uso", href: "/termos" },
      { label: "Privacidade", href: "/privacidade" },
    ],
  },
];

export default async function SiteFooter() {
  const config = await getConfiguracoesSite();
  return (
    <footer className="mt-auto border-t border-border bg-surface-alt">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-8 gap-y-10 px-6 py-12 sm:grid-cols-[1.2fr_repeat(2,1fr)] lg:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div className="col-span-2 sm:col-span-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-getfesta.svg"
            alt="GetFesta — quem faz sua festa acontecer"
            className="h-auto w-[228px] sm:w-[190px]"
          />
          <p className="mt-4 max-w-xs text-[12.5px] leading-relaxed text-muted">
            O marketplace que conecta clientes a fornecedores de festas e eventos — sem custo para quem contrata.
          </p>
          <SocialIcons
            className="mt-4 justify-center sm:justify-start"
            instagram={config[CONFIG_SOCIAL_INSTAGRAM]}
            tiktok={config[CONFIG_SOCIAL_TIKTOK]}
            youtube={config[CONFIG_SOCIAL_YOUTUBE]}
            mobileScale
          />
        </div>

        {COLUNAS.map((col) => (
          <div key={col.titulo}>
            <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wide text-muted-2">{col.titulo}</h4>
            <ul className="flex flex-col gap-2.5 text-[13px] font-semibold text-muted">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-accent-dark">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border px-6 py-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 text-[11.5px] text-muted">
          <p>
            GetFesta é uma ferramenta de conexão entre clientes e prestadores independentes — não é empregadora,
            contratante nem garante a qualidade do serviço prestado.
          </p>
          <p className="text-muted-2">
            ©{new Date().getFullYear()} GetFesta. Todos os direitos reservados. É proibida a reprodução, distribuição ou
            transmissão total ou parcial deste conteúdo, por qualquer meio, sem a autorização prévia e por escrito dos autores.
          </p>
        </div>
      </div>
    </footer>
  );
}
