import Link from "next/link";

const ATALHOS = [
  { href: "/painel/recebimentos", emoji: "💰", titulo: "Recebimentos", texto: "Quanto falta receber de cada cliente" },
  { href: "/painel/freelas", emoji: "⭐", titulo: "Meus freelas", texto: "Convide quem já trabalhou bem com você" },
  { href: "/painel/catalogo", emoji: "📒", titulo: "Catálogo de serviços", texto: "Seus preços prontos para as propostas" },
] as const;

/** Atalhos para as ferramentas da empresa (no celular não há menu lateral). */
export default function AtalhosEmpresa({ className = "" }: { className?: string }) {
  return (
    <section aria-label="Ferramentas da empresa" className={`grid gap-3 sm:grid-cols-3 ${className}`}>
      {ATALHOS.map((a) => (
        <Link key={a.href} href={a.href} className="card-hover flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <span className="text-[22px]" aria-hidden="true">
            {a.emoji}
          </span>
          <span>
            <span className="block text-[14px] font-extrabold">{a.titulo}</span>
            <span className="mt-0.5 block text-[12.5px] text-muted">{a.texto}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
