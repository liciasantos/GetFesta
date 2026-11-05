import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listAnunciosAdmin } from "@/lib/data/anuncios";
import { LOCAIS_ANUNCIO } from "@/lib/anuncios";
import { Badge, buttonClass } from "@/components/ui";
import { formatDateBR } from "@/lib/format";
import AnuncioRowActions from "@/components/admin/AnuncioRowActions";

export const dynamic = "force-dynamic";

export default async function AdminAnunciosPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const anuncios = await listAnunciosAdmin();
  const hoje = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href="/admin"
        className="text-[12.5px] font-bold text-accent-dark underline"
      >
        ← Painel administrativo
      </Link>

      <div className="mb-1 mt-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Anúncios pagos</h1>
        <Link
          href="/admin/anuncios/novo"
          className={buttonClass("primary", "sm")}
        >
          + Novo anúncio
        </Link>
      </div>
      <p className="text-sm text-muted">
        Serviços de parceiros (fora dos fornecedores de festa), sempre com a
        tarja “Anúncio pago”. Aparecem na página inicial e nos painéis de
        cliente, empresa e profissional. Cada lugar mostra até 3 anúncios, na
        ordem desta lista.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {anuncios.map((a, i) => {
          const agendado = a.inicio_em && a.inicio_em > hoje;
          const encerrado = a.fim_em && a.fim_em < hoje;
          const status = !a.ativo
            ? "Pausado"
            : encerrado
              ? "Encerrado"
              : agendado
                ? "Agendado"
                : "No ar";
          const tom =
            status === "No ar"
              ? "ok"
              : status === "Agendado"
                ? "warn"
                : "muted";
          return (
            <article
              key={a.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-start"
            >
              {a.imagem ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.imagem}
                  alt=""
                  className="aspect-[16/9] w-full rounded-lg object-cover sm:w-40"
                />
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center rounded-lg bg-surface-alt text-[11px] text-muted-2 sm:w-40">
                  Sem imagem
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{a.titulo}</span>
                  <Badge tone={tom}>{status}</Badge>
                </div>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {a.anunciante} ·{" "}
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all font-semibold text-accent-dark underline"
                  >
                    {a.url.replace(/^https:\/\/(www\.)?/, "")}
                  </a>
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  {a.locais.map((l) => LOCAIS_ANUNCIO[l] ?? l).join(" · ")}
                  {(a.inicio_em || a.fim_em) &&
                    ` · ${a.inicio_em ? `de ${formatDateBR(a.inicio_em)}` : "já no ar"}${a.fim_em ? ` até ${formatDateBR(a.fim_em)}` : ""}`}
                </p>
                <p className="mt-1 text-[12.5px]">
                  <b>{a.cliques30}</b>{" "}
                  {a.cliques30 === 1 ? "clique" : "cliques"} em 30 dias ·{" "}
                  {a.cliquesTotal} no total ·{" "}
                  {a.visualizacoes30.toLocaleString("pt-BR")}{" "}
                  {a.visualizacoes30 === 1 ? "exibição" : "exibições"} em 30
                  dias
                </p>
                <div className="mt-3">
                  <AnuncioRowActions
                    id={a.id}
                    ativo={a.ativo}
                    isPrimeiro={i === 0}
                    isUltimo={i === anuncios.length - 1}
                  />
                </div>
              </div>
            </article>
          );
        })}
        {anuncios.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-[13px] text-muted">
            Nenhum anúncio cadastrado ainda.
          </p>
        )}
      </div>
    </div>
  );
}
