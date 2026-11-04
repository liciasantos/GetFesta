import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getMetricasProdutosAdmin,
  listProdutosAfiliadosAdmin,
} from "@/lib/data/admin";
import { Badge, buttonClass, PlaceholderImg } from "@/components/ui";
import { formatCurrencyBRL } from "@/lib/format";
import { labelCategoriaProduto } from "@/lib/produtos-afiliados-constantes";
import ProdutoAfiliadoRowActions from "@/components/admin/ProdutoAfiliadoRowActions";

export const dynamic = "force-dynamic";

export default async function AdminProdutosAfiliadosPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const [produtos, metricas] = await Promise.all([
    listProdutosAfiliadosAdmin(),
    getMetricasProdutosAdmin(),
  ]);
  const { resumo, porProduto } = metricas;
  const vazio = { cliques30: 0, cliquesTotal: 0, visualizacoes30: 0 };
  const maisClicados = produtos
    .map((p) => ({ p, m: porProduto[p.id] ?? vazio }))
    .filter((x) => x.m.cliques30 > 0)
    .sort((a, b) => b.m.cliques30 - a.m.cliques30)
    .slice(0, 5);
  const taxa =
    resumo.visualizacoes30 > 0
      ? Math.round((resumo.cliques30 / resumo.visualizacoes30) * 1000) / 10
      : null;
  const kpis = [
    { valor: resumo.cliquesHoje, rotulo: "Cliques hoje" },
    { valor: resumo.cliques7, rotulo: "Últimos 7 dias" },
    { valor: resumo.cliques30, rotulo: "Últimos 30 dias" },
    { valor: resumo.cliquesTotal, rotulo: "Desde o início" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href="/admin"
        className="text-[12.5px] font-bold text-accent-dark underline"
      >
        ← Painel administrativo
      </Link>

      <div className="mb-1 mt-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Produtos para sua festa</h1>
        <Link
          href="/admin/produtos-afiliados/novo"
          className={buttonClass("primary", "sm")}
        >
          + Cadastrar produto
        </Link>
      </div>
      <p className="text-sm text-muted">
        Vitrine de fantasias e acessórios afiliados do Mercado Livre — controla
        o que aparece em{" "}
        <Link href="/produtos" className="font-bold text-accent-dark underline">
          /produtos
        </Link>
        .
      </p>

      <section className="mt-6" aria-labelledby="cliques-titulo">
        <h2
          id="cliques-titulo"
          className="text-[11px] font-bold uppercase tracking-wide text-muted-2"
        >
          Cliques em “Ver no Mercado Livre”
        </h2>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {kpis.map((k, i) => (
            <div
              key={k.rotulo}
              className={`rounded-xl border p-3.5 ${i === 2 ? "border-accent bg-accent-soft" : "border-border bg-surface"}`}
            >
              <div
                className={`font-display text-xl font-extrabold ${i === 2 ? "text-accent-dark" : ""}`}
              >
                {k.valor.toLocaleString("pt-BR")}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-2">
                {k.rotulo}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {resumo.visualizacoes30.toLocaleString("pt-BR")} visualizações de
          produto nos últimos 30 dias
          {taxa !== null && (
            <>
              {" "}
              · <b>{taxa.toLocaleString("pt-BR")}%</b> viraram clique
            </>
          )}
          .
        </p>

        {maisClicados.length > 0 && (
          <div className="mt-3 rounded-xl border border-border bg-surface p-4">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-2">
              Mais clicados (30 dias)
            </h3>
            <ol className="flex flex-col gap-1.5 text-[13px]">
              {maisClicados.map(({ p, m }, i) => (
                <li
                  key={p.id}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="min-w-0 truncate">
                    <span className="mr-1.5 font-bold text-muted-2">
                      {i + 1}.
                    </span>
                    {p.nome}
                  </span>
                  <b className="shrink-0">
                    {m.cliques30} {m.cliques30 === 1 ? "clique" : "cliques"}
                  </b>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <h2 className="mb-2 mt-8 text-[11px] font-bold uppercase tracking-wide text-muted-2">
        Produtos cadastrados
      </h2>
      <div className="flex flex-col gap-2.5">
        {produtos.map((p) => {
          const m = porProduto[p.id] ?? vazio;
          return (
            <div
              key={p.id}
              className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                {p.imagem_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imagem_url}
                    alt={p.nome}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                ) : (
                  <PlaceholderImg className="h-14 w-14 rounded-lg" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{p.nome}</span>
                    <Badge tone="muted">
                      {labelCategoriaProduto(p.categoria)}
                    </Badge>
                    {p.tema && <Badge tone="muted">{p.tema}</Badge>}
                    {p.destaque && <Badge tone="ad">Destaque</Badge>}
                    <Badge tone={p.ativo ? "ok" : "muted"}>
                      {p.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                    {!p.url_afiliado && (
                      <Badge tone="warn">Sem link de afiliado</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] text-muted">
                    {formatCurrencyBRL(Number(p.preco))} ·{" "}
                    <b className="text-text">{m.cliques30}</b>{" "}
                    {m.cliques30 === 1 ? "clique" : "cliques"} em 30 dias ·{" "}
                    {m.cliquesTotal} no total · {m.visualizacoes30}{" "}
                    {m.visualizacoes30 === 1 ? "visualização" : "visualizações"}{" "}
                    em 30 dias
                  </p>
                </div>
              </div>
              <ProdutoAfiliadoRowActions
                produtoId={p.id}
                ativo={p.ativo}
                destaque={p.destaque}
              />
            </div>
          );
        })}
        {produtos.length === 0 && (
          <p className="text-sm text-muted">Nenhum produto cadastrado ainda.</p>
        )}
      </div>
    </div>
  );
}
