import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { buttonClass } from "@/components/ui";
import Logo from "@/components/Logo";
import MobileNav from "@/components/MobileNav";
import AtendeMenu from "@/components/AtendeMenu";
import UtilityBar from "@/components/UtilityBar";
import FeedbackLink from "@/components/feedback/FeedbackLink";
import PesquisaGeral from "@/components/feedback/PesquisaGeral";

/** Login/conta agora vive na UtilityBar (faixa acima, só desktop) - o
 * cabeçalho principal fica livre pra caber os links sem cortar nada.
 * "Pra empresas"/"Pra profissionais" (soltos antes) virou o menu AtendeMenu
 * ("Trabalha com festas?"), e o "Publicar pedido" que existia como link solto E
 * como botão virou só o botão (era duplicado). */
export default async function SiteHeader() {
  const session = await getSession();

  const loggedInLinksMobile = (
    <>
      {session?.tipo === "empresa" && (
        <>
          <Link href="/painel" className={buttonClass("secondary", "sm")}>
            Meu painel
          </Link>
          <FeedbackLink className={buttonClass("ghost", "sm")}>Enviar feedback</FeedbackLink>
          <form action={logoutAction}>
            <button className={buttonClass("ghost", "sm")}>Sair</button>
          </form>
        </>
      )}
      {session?.tipo === "cliente" && (
        <>
          <Link href="/meus-pedidos" className={buttonClass("secondary", "sm")}>
            Meus pedidos
          </Link>
          <FeedbackLink className={buttonClass("ghost", "sm")}>Enviar feedback</FeedbackLink>
          <form action={logoutAction}>
            <button className={buttonClass("ghost", "sm")}>Sair</button>
          </form>
        </>
      )}
      {session?.tipo === "profissional" && (
        <>
          <Link href="/perfil-profissional" className={buttonClass("secondary", "sm")}>
            Meu catálogo
          </Link>
          <FeedbackLink className={buttonClass("ghost", "sm")}>Enviar feedback</FeedbackLink>
          <form action={logoutAction}>
            <button className={buttonClass("ghost", "sm")}>Sair</button>
          </form>
        </>
      )}
      {session?.tipo === "admin" && (
        <>
          <Link href="/admin" className={buttonClass("secondary", "sm")}>
            Admin
          </Link>
          <form action={logoutAction}>
            <button className={buttonClass("ghost", "sm")}>Sair</button>
          </form>
        </>
      )}
    </>
  );

  const navLinksMobile = (
    <>
      <Link href="/" className="hover:text-text">
        Início
      </Link>
      <Link href="/busca" className="hover:text-text">
        Buscar fornecedores
      </Link>
      <Link href="/publicar-pedido" className="hover:text-text">
        Publicar pedido
      </Link>
      <Link href="/produtos" className="inline-flex items-center gap-1.5 hover:text-text">
        Produtos para sua festa
        <span className="rounded-full bg-gold-soft px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#8a6300]">
          Novo
        </span>
      </Link>
      <Link href="/empresas" className="hover:text-text">
        Pra empresas
      </Link>
      <Link href="/profissionais" className="hover:text-text">
        Pra profissionais
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <UtilityBar />
      <PesquisaGeral />

      <div className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Logo />

        {/* entre 768 e 1024px os 5 itens não cabiam e o "Início" encostava no logo:
            ali o espaçamento diminui e o "Início" some (o logo já leva pra home) */}
        <nav className="ml-6 hidden items-center gap-4 whitespace-nowrap text-[13px] font-semibold text-muted md:flex lg:gap-7 lg:text-[13.5px]">
          <Link href="/" className="hidden hover:text-text lg:inline">
            Início
          </Link>
          {/* tablet (768-1023px): rótulos curtos - os completos não cabiam e
              empurravam o "Publicar pedido" pra fora da tela */}
          <Link href="/busca" className="hover:text-text">
            <span className="lg:hidden">Buscar</span>
            <span className="hidden lg:inline">Buscar fornecedores</span>
          </Link>
          <Link href="/produtos" className="inline-flex items-center gap-1.5 hover:text-text">
            <span className="lg:hidden">Produtos</span>
            <span className="hidden lg:inline">Produtos para sua festa</span>
            <span className="hidden rounded-full bg-gold-soft px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#8a6300] lg:inline">
              Novo
            </span>
          </Link>
          <AtendeMenu />
          <div className="flex items-center gap-2 border-l border-border pl-4 lg:gap-3 lg:pl-6">
            {!session && (
              <>
                <Link href="/entrar" className="rounded-lg px-2 py-1.5 text-[13px] font-extrabold text-text hover:bg-surface-alt">
                  Entrar
                </Link>
                <Link href="/cadastro" className={`${buttonClass("ghost", "sm")} max-lg:hidden`}>
                  Cadastre-se
                </Link>
              </>
            )}
            <Link href="/publicar-pedido" className={buttonClass("primary", "sm")}>
              Publicar pedido
            </Link>
          </div>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          {!session && (
            <Link href="/entrar" className="rounded-lg border border-accent-soft-2 bg-accent-soft px-3 py-1.5 text-[13px] font-extrabold text-accent-dark">
              Entrar
            </Link>
          )}
        <MobileNav>
          <div className="flex flex-col gap-3.5 text-[14px] font-semibold text-muted">{navLinksMobile}</div>
          {session ? (
            <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">{loggedInLinksMobile}</div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="grid grid-cols-2 gap-2">
                <Link href="/entrar" className={`${buttonClass("secondary", "sm")} justify-center`}>
                  Entrar
                </Link>
                <Link href="/cadastro" className={`${buttonClass("ghost", "sm")} justify-center`}>
                  Cadastre-se
                </Link>
              </div>
              <Link href="/publicar-pedido" className={`${buttonClass("primary", "sm")} justify-center`}>
                Publicar pedido
              </Link>
            </div>
          )}
        </MobileNav>
        </div>
      </div>
    </header>
  );
}
