import Link from "next/link";
import BgImage from "@/components/BgImage";
import { Icon, type IconName } from "@/components/Icon";

const PASSOS: Array<{ n: string; icone: IconName; titulo: string; texto: string }> = [
  { n: "01", icone: "clipboard", titulo: "Publique seu pedido", texto: "Tipo de festa, data e o que procura. Leva 2 minutos, sem criar conta." },
  { n: "02", icone: "users", titulo: "Empresas te respondem", texto: "Fornecedores da sua região avaliam e manifestam interesse." },
  { n: "03", icone: "chat", titulo: "Combine no WhatsApp", texto: "Interesse aceito, contato liberado direto no WhatsApp." },
];

/** "Como funciona" em 3 passos: foto de fundo com profundidade (parallax),
 * cartões com ícone grande que entram em sequência ao rolar. A foto vem de
 * /admin/aparencia (config como_funciona_bg). */
export default function ComoFunciona({ fundo }: { fundo: string }) {
  return (
    <section id="como-funciona" className="reveal parallax-ref relative isolate w-full overflow-hidden bg-[#1a120d] px-6 py-16 sm:py-24">
      <div className="parallax-meio absolute inset-x-0 -inset-y-[10%] -z-10">
        <BgImage src={fundo} className="object-cover" sizes="100vw" />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1a0f08]/80 via-[#1a0f08]/65 to-[#1a0f08]/85" />

      <div className="mx-auto max-w-6xl">
        <div className="reveal-filho text-center" style={{ ["--i" as string]: 0 }}>
          <span className="section-kicker justify-center !text-[#ffb08f]">Como funciona</span>
          <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight text-white sm:text-[40px]">
            Do pedido ao fornecedor certo em três passos
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[14.5px] text-white/75">Sem custo pra quem contrata.</p>
        </div>

        <ol className="relative mt-12 grid gap-5 sm:grid-cols-3 sm:gap-6">
          {/* linha que liga os passos (só no desktop, atrás dos cartões) */}
          <div aria-hidden className="absolute inset-x-[16%] top-[58px] hidden h-px bg-gradient-to-r from-transparent via-white/30 to-transparent sm:block" />
          {PASSOS.map((p, i) => (
            <li
              key={p.n}
              className="reveal-filho relative rounded-2xl border border-white/15 bg-white/10 p-7 text-center backdrop-blur-md"
              style={{ ["--i" as string]: i + 1 }}
            >
              <div className="relative mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full bg-accent-strong text-white shadow-[0_12px_30px_-8px_rgba(210,68,32,0.8)]">
                <Icon name={p.icone} className="h-10 w-10" />
                <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[12px] font-extrabold text-accent-dark">
                  {p.n}
                </span>
              </div>
              <h3 className="mt-5 text-[18px] font-extrabold text-white">{p.titulo}</h3>
              <p className="mx-auto mt-2 max-w-[250px] text-[13.5px] leading-relaxed text-white/75">{p.texto}</p>
            </li>
          ))}
        </ol>

        <div className="reveal-filho mt-10 text-center" style={{ ["--i" as string]: 4 }}>
          <Link
            href="#publicar-pedido"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-[15px] font-bold text-accent-dark transition-[transform,background-color] duration-150 hover:bg-white/90 active:scale-[0.97]"
          >
            Publicar meu pedido <span aria-hidden>→</span>
          </Link>
          <Link href="/quem-somos" className="ml-3 inline-block text-[13px] font-bold text-white/80 underline-offset-4 hover:underline">
            Conheça a GetFesta
          </Link>
        </div>
      </div>
    </section>
  );
}
