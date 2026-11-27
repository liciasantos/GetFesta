import Link from "next/link";
import AppBannerFechar from "./AppBannerFechar";

/** Faixa "Leve a GetFesta no celular" → /baixar-app. Some sozinha quando a
 * pessoa já está no app instalado (media query display-mode, sem piscar).
 * `dispensavel`: nos painéis, com × que esconde por 30 dias neste aparelho. */
export default function AppBanner({
  publico = "geral",
  dispensavel = false,
  className = "",
}: {
  publico?: "geral" | "profissional" | "empresa" | "cliente";
  dispensavel?: boolean;
  className?: string;
}) {
  const texto = {
    geral: "Instale em segundos no Android, iPhone ou computador e receba os avisos da sua conta na hora, sem ocupar memória.",
    profissional: "Receba as vagas novas da sua função como notificação, antes de todo mundo. Instala em segundos, sem loja de apps.",
    empresa: "Pedidos de orçamento e candidatos chegando como notificação no celular. Instala em segundos, sem loja de apps.",
    cliente: "Acompanhe seus pedidos e fornecedores direto da tela de início. Instala em segundos, sem loja de apps.",
  }[publico];

  const conteudo = (
    <div
      data-app-banner
      className={`relative overflow-hidden rounded-2xl border border-[#3a4652] bg-[linear-gradient(100deg,#1f2933_0%,#25313c_55%,#5a3a3a_85%,#8a4a3a_100%)] p-4 text-white shadow-card sm:p-5 [@media(display-mode:standalone)]:hidden ${className}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={56} height={56} className="h-12 w-12 shrink-0 rounded-xl ring-1 ring-white/15 sm:h-14 sm:w-14" />
          <div className="min-w-0 pr-6 sm:pr-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#ff9a7f]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              App oficial da GetFesta
            </p>
            <p className="mt-1 font-display text-[18px] font-extrabold leading-tight sm:text-[20px]">Leve a GetFesta no celular</p>
            <p className="mt-1 text-[13px] leading-relaxed text-white/75">{texto}</p>
          </div>
        </div>
        <Link
          href="/baixar-app"
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent-strong px-5 text-[15px] font-bold text-white shadow-md hover:bg-accent-dark"
        >
          📲 Baixar o app
        </Link>
      </div>
    </div>
  );

  return dispensavel ? <AppBannerFechar>{conteudo}</AppBannerFechar> : conteudo;
}
