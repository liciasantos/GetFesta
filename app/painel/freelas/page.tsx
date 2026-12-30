import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { listMeusFreelas } from "@/lib/data/freelas";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Icon } from "@/components/Icon";
import FreelaFavoritoButton from "@/components/FreelaFavoritoButton";

export const metadata: Metadata = { title: "Meus freelas", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MeusFreelasPage() {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const freelas = await listMeusFreelas(session.usuarioId);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-extrabold">Meus freelas</h1>
      <p className="mt-1 text-sm text-muted">Os profissionais de confiança da sua empresa. Quando abrir uma vaga, é só convidar quem já trabalhou bem com você.</p>

      <div className="mt-5 rounded-xl border border-border bg-surface-alt/60 p-4 text-[13px] leading-relaxed">
        <b>Como funciona</b>
        <ol className="mt-1.5 list-decimal pl-5 text-muted">
          <li>Na página de uma vaga, toque em <b className="text-text">☆ Salvar nos meus freelas</b> no profissional que você gostou.</li>
          <li>Ele aparece aqui, com a nota e quantas vezes trabalhou com você.</li>
          <li>Na próxima vaga da mesma função, use <b className="text-text">💌 Convidar</b>: ele recebe o aviso na hora.</li>
        </ol>
      </div>

      {freelas.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-[15px] font-bold">Você ainda não salvou nenhum freela</p>
          <p className="mt-1 text-[13px] text-muted">Abra uma das suas vagas e salve quem trabalhou bem com você.</p>
          <Link href="/painel/vagas" className="mt-3 inline-block text-[13px] font-bold text-accent-dark underline">
            Ir para minhas vagas →
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {freelas.map((f) => (
            <li key={f.profissional_id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-3">
                {f.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={f.foto} alt={f.nome} className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft font-display text-lg font-extrabold text-accent-dark">{f.nome[0]?.toUpperCase()}</div>
                )}
                <div className="min-w-0">
                  <Link href={`/profissional/${f.slug}`} className="block truncate text-[15px] font-extrabold hover:underline">
                    {f.nome}
                  </Link>
                  <p className="truncate text-[12.5px] text-muted">{f.funcoes.join(" · ") || "Profissional"}</p>
                  <p className="mt-0.5 text-[12px] font-semibold">
                    {f.nota_media ? (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="star" filled className="h-3.5 w-3.5 text-gold" /> {f.nota_media.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} ({f.total_avaliacoes})
                      </span>
                    ) : (
                      <span className="text-muted">Ainda sem avaliações</span>
                    )}
                    {f.trabalhos_juntos > 0 && <span className="ml-2 text-ok">· {f.trabalhos_juntos === 1 ? "1 trabalho com você" : `${f.trabalhos_juntos} trabalhos com você`}</span>}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {f.telefone && (
                  <a
                    href={buildWhatsAppLink(f.telefone, `Olá ${f.nome.split(" ")[0]}! Aqui é da empresa que contratou você pela GetFesta. Posso te chamar para um novo trabalho?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-accent-strong px-3 py-1.5 text-[12px] font-bold text-white hover:bg-accent-dark"
                  >
                    <Icon name="chat" className="h-4 w-4" /> WhatsApp
                  </a>
                )}
                <FreelaFavoritoButton profissionalId={f.profissional_id} inicial compacto />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
