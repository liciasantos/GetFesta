import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import CookieConsent from "@/components/CookieConsent";
import GoogleAdBanner from "@/components/GoogleAdBanner";
import GoogleAdsenseHead from "@/components/GoogleAdsenseHead";
import ClarityScript from "@/components/ClarityScript";
import GoogleTagManagerScript, { GoogleTagManagerNoScript } from "@/components/GoogleTagManager";
import MobileAccountNav from "@/components/MobileAccountNav";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import ProgressoNavegacao from "@/components/ProgressoNavegacao";
import VoltarAoTopo from "@/components/VoltarAoTopo";
import PedirNotificacoes from "@/components/app/PedirNotificacoes";
import { vapidPublicKey } from "@/lib/push";
import { SCRIPT_CAPTURA_INSTALACAO } from "@/lib/pwa";
import { getSession } from "@/lib/auth";
import { getVagasBadgeCount } from "@/lib/data/vagas";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const TITULO_SITE = "GetFesta — quem faz sua festa acontecer";
const DESCRICAO_SITE = "Marketplace que conecta clientes a fornecedores de festas e eventos — sem custo para quem contrata.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITULO_SITE,
  description: DESCRICAO_SITE,
  // Padrão pra toda página que não define o próprio openGraph/twitter (ex:
  // perfil de empresa, vaga) - sem isso, links compartilhados no WhatsApp/
  // Instagram/etc não mostravam nenhuma prévia (nem imagem, nem texto
  // customizado). A imagem é o JPEG leve public/og-getfesta.jpg (1200x630, ~90 KB):
  // o WhatsApp ignora prévias pesadas.
  openGraph: {
    title: TITULO_SITE,
    description: DESCRICAO_SITE,
    url: SITE_URL,
    siteName: "GetFesta",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/og-getfesta.jpg", width: 1200, height: 630, alt: "GetFesta: encontre quem faz sua festa acontecer" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO_SITE,
    description: DESCRICAO_SITE,
    images: ["/og-getfesta.jpg"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GetFesta",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#1F2933",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  // selo numérico ao lado de "Vagas" nas barras de navegação (ver components/NavBadge.tsx)
  const vagasBadge =
    session && (session.tipo === "profissional" || session.tipo === "empresa")
      ? await getVagasBadgeCount(session.tipo, session.usuarioId)
      : 0;

  return (
    <html lang="pt-BR" className={`h-full ${inter.variable} ${manrope.variable}`}>
      <head>
        {/* guarda o "Instalar app" do Chrome antes do React carregar (ver lib/pwa.ts) */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_CAPTURA_INSTALACAO }} />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        {/* strategy="afterInteractive" (ver GoogleTagManager.tsx) - o Next.js
            ainda injeta esse script no <head>, independente de estar
            declarado aqui dentro do <body>, só que sem bloquear a hidratação
            da página. */}
        <GoogleTagManagerScript />
        <GoogleTagManagerNoScript />
        <GoogleAdsenseHead />
        <ClarityScript />
        <ProgressoNavegacao />
        <SiteHeader />
        <main className="flex-1">
          <MobileAccountNav tipo={session?.tipo ?? null} vagasBadge={vagasBadge}>{children}</MobileAccountNav>
        </main>
        <GoogleAdBanner />
        <SiteFooter />
        <CookieConsent />
        <PwaServiceWorker />
        <VoltarAoTopo />
        <PedirNotificacoes chavePublica={vapidPublicKey()} logado={!!session} />
      </body>
    </html>
  );
}
