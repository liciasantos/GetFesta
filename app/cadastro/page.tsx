import Link from "next/link";
import type { Metadata } from "next";
import { paginaMetadata } from "@/lib/seo";

export const metadata: Metadata = paginaMetadata({
  title: "Cadastre-se grátis | GetFesta",
  description: "Crie sua conta no GetFesta: para fazer sua festa, para sua empresa de festas ou como profissional freelancer.",
});

/** Escolha do tipo de conta em linguagem de quem usa ("vou fazer uma festa"),
 * não de sistema ("cliente"). Cada cartão leva direto pro cadastro certo. */
const OPCOES = [
  {
    emoji: "🎉",
    titulo: "Vou fazer uma festa",
    texto: "Diga o que você precisa e receba propostas de fornecedores no WhatsApp. É grátis.",
    exemplo: "Aniversário, casamento, formatura, evento da empresa",
    href: "/cadastro/cliente",
    botao: "Criar conta para minha festa",
    cor: "bg-[#fff1ea]",
  },
  {
    emoji: "🏢",
    titulo: "Tenho uma empresa de festas",
    texto: "Seja encontrado por clientes da sua região e receba pedidos de orçamento.",
    exemplo: "Buffet, decoração, salão, animação, fotografia",
    href: "/cadastro/empresa",
    botao: "Cadastrar minha empresa",
    cor: "bg-[#eef3ff]",
  },
  {
    emoji: "🎤",
    titulo: "Sou profissional freelancer",
    texto: "Monte seu catálogo e seja chamado por empresas para trabalhar em festas.",
    exemplo: "Ator, animador, garçom, recreador, fotógrafo",
    href: "/cadastro/profissional",
    botao: "Criar meu catálogo",
    cor: "bg-[#eaf7ef]",
  },
] as const;

export default async function CadastroPage({ searchParams }: { searchParams: Promise<{ semConta?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-center text-2xl font-extrabold sm:text-[28px]">Como você quer usar o GetFesta?</h1>
      <p className="mt-2 text-center text-[14px] text-muted">Escolha uma opção. Você leva 1 minuto e não paga nada para começar.</p>

      {sp.semConta && (
        <p className="mt-4 rounded-lg border border-note-border bg-note-bg p-3 text-center text-[13px] font-semibold text-note-text">
          Não encontramos uma conta com esse e-mail do Google. Escolha abaixo como você quer se cadastrar.
        </p>
      )}

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {OPCOES.map((o) => (
          <Link
            key={o.href}
            href={o.href}
            className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-[30px] ${o.cor}`} aria-hidden>
              {o.emoji}
            </span>
            <h2 className="mt-3 text-[17px] font-extrabold leading-tight">{o.titulo}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{o.texto}</p>
            <p className="mt-2 text-[12px] text-muted-2">{o.exemplo}</p>
            <span className="mt-4 rounded-full bg-accent-strong px-4 py-2.5 text-center text-[13.5px] font-bold text-white group-hover:bg-accent-dark">
              {o.botao}
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-8 text-center text-[14px] text-muted">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-extrabold text-accent-dark underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
