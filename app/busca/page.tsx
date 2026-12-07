import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { listCategorias, listCidades } from "@/lib/data/geo";
import { paginaMetadata } from "@/lib/seo";
import { ESTADOS } from "@/lib/estados";
import FiltroEstadoCidade from "@/components/busca/FiltroEstadoCidade";
import { searchEmpresas } from "@/lib/data/empresas";
import { getConfiguracoesSite, CONFIG_BUSCA_BANNER_BG } from "@/lib/data/config";
import { getRegiaoAtual } from "@/lib/actions/regiao";
import { Badge, PlaceholderImg } from "@/components/ui";
import BgImage from "@/components/BgImage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = paginaMetadata({
  title: "Buscar Fornecedores de Festa | GetFesta",
  description: "Filtre buffets, decoradores, salões, fotógrafos e outros fornecedores de festa por categoria, estado, cidade e orçamento — grátis, sem cadastro.",
});

const FAIXAS = [
  { value: "", label: "Qualquer orçamento" },
  { value: "ate_700", label: "Até R$ 700" },
  { value: "700_3000", label: "R$ 700 – R$ 3.000" },
  { value: "3000_8000", label: "R$ 3.000 – R$ 8.000" },
  { value: "acima_8000", label: "Acima de R$ 8.000" },
] as const;

export default async function BuscaPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; estado?: string; cidadeId?: string; faixa?: string }>;
}) {
  const sp = await searchParams;
  const [regiaoAtual, cidades] = await Promise.all([getRegiaoAtual(), listCidades()]);

  // Estado: o escolhido na busca; se a pessoa ainda não buscou, o da região
  // escolhida na barra do topo (ou o da cidade, em links antigos ?cidadeId=).
  // "Todos os estados" na busca (estado="") vale mais que a região do topo.
  const cidadeEscolhida = sp.cidadeId ? cidades.find((c) => c.id === Number(sp.cidadeId)) : undefined;
  const estadosComCidades = ESTADOS.filter((e) => cidades.some((c) => c.estado === e.sigla));
  const estadoValido = (s: string | null | undefined) => (s && estadosComCidades.some((e) => e.sigla === s) ? s : "");
  const estado =
    sp.estado !== undefined ? estadoValido(sp.estado) : estadoValido(cidadeEscolhida?.estado ?? regiaoAtual);
  // cidade só vale se for do estado escolhido
  const cidade = cidadeEscolhida && (!estado || cidadeEscolhida.estado === estado) ? cidadeEscolhida : undefined;

  const [categorias, empresas, config] = await Promise.all([
    listCategorias(),
    searchEmpresas({
      categoriaSlug: sp.categoria || undefined,
      cidadeId: cidade?.id,
      estado: !cidade && estado ? estado : undefined,
      faixa: (sp.faixa as "ate_700" | "700_3000" | "3000_8000" | "acima_8000") || undefined,
    }),
    getConfiguracoesSite(),
  ]);
  const nomeEstado = ESTADOS.find((e) => e.sigla === estado)?.nome;

  return (
    <div>
      {/* BANNER — fundo full-bleed atras do titulo e da caixa de busca */}
      <div className="relative flex min-h-[280px] w-full items-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/busca-banner-bg.svg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        {/* foto sutil por cima da cor de fundo, opacidade baixa pra não brigar com o texto */}
        <BgImage src={config[CONFIG_BUSCA_BANNER_BG]} className="object-cover opacity-20" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-6 py-10">
          <h1 className="text-2xl font-extrabold text-white sm:text-[28px]">Buscar fornecedores</h1>
          <p className="mt-1 text-[13.5px] text-white/85">Filtre por categoria, estado, cidade e faixa de orçamento.</p>

          <form className="mt-5 grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-surface p-4 shadow-card-hover sm:grid-cols-2 lg:grid-cols-5">
            <label className="sr-only" htmlFor="busca-categoria">
              Categoria
            </label>
            <select id="busca-categoria" name="categoria" defaultValue={sp.categoria ?? ""} className="rounded-md border border-border px-2.5 py-2 text-[16px] sm:text-sm">
              <option value="">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.nome}
                </option>
              ))}
            </select>
            <FiltroEstadoCidade
              key={`${estado}-${cidade?.id ?? ""}`}
              estados={estadosComCidades.map((e) => ({ sigla: e.sigla, nome: e.nome }))}
              cidades={cidades}
              estadoInicial={estado}
              cidadeInicial={cidade ? String(cidade.id) : ""}
            />
            <label className="sr-only" htmlFor="busca-faixa">
              Orçamento
            </label>
            <select id="busca-faixa" name="faixa" defaultValue={sp.faixa ?? ""} className="rounded-md border border-border px-2.5 py-2 text-[16px] sm:text-sm">
              {FAIXAS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <button className="min-h-11 rounded-lg bg-accent-strong px-4 py-2 text-sm font-bold text-white hover:bg-accent-dark sm:col-span-2 lg:col-span-1">Filtrar</button>
          </form>
        </div>
      </div>

      {/* RESULTADOS — fundo branco, separado do banner */}
      <div className="bg-white px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {empresas.map((e) => (
              <Link
                key={e.usuario_id}
                href={`/empresa/${e.slug}`}
                className="card-hover overflow-hidden rounded-xl border border-border bg-surface hover:border-accent-soft-2"
              >
                {e.foto_capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={e.foto_capa} alt={e.nome_fantasia} className="h-48 w-full object-cover" />
                ) : (
                  <PlaceholderImg className="h-48 w-full" />
                )}
                <div className="p-3">
                  <div className="text-[13px] font-bold">{e.nome_fantasia}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {e.categorias.join(", ") || "Fornecedor"} · {e.cidades.join(", ")}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    {e.nota_exibida ? <span className="inline-flex items-center gap-1"><Icon name="star" filled className="h-3.5 w-3.5 text-gold" /> {Number(e.nota_exibida).toFixed(1)} ({e.total_avaliacoes_exibido})</span> : "Empresa nova na GetFesta"}
                    {e.preco_a_partir_de ? ` · a partir de R$ ${Number(e.preco_a_partir_de).toLocaleString("pt-BR")}` : ""}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {e.aprovada_para_destaque && <Badge tone="ad">Destaque</Badge>}
                    {e.selo_verificado && <Badge tone="ok">Selo verificado</Badge>}
                    {!e.perfil_reivindicado && <Badge tone="warn">Perfil não confirmado</Badge>}
                  </div>
                </div>
              </Link>
            ))}
            {empresas.length === 0 && (
              <p className="col-span-full text-sm text-muted">
                {cidade
                  ? `Nenhum fornecedor encontrado em ${cidade.nome} ainda. Tente buscar só pelo estado, sem escolher a cidade.`
                  : nomeEstado
                    ? `Nenhum fornecedor encontrado em ${nomeEstado} ainda. Tente outra categoria ou "Todos os estados".`
                    : "Nenhum fornecedor encontrado por aqui ainda. Tente outra categoria ou faixa de orçamento."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
