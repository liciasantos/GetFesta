import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import { listCatalogo } from "@/lib/data/catalogo";
import { excluirItemCatalogo, salvarItemCatalogo } from "@/lib/actions/catalogo";
import BotaoEnviar from "@/components/BotaoEnviar";
import NovoItemCatalogoForm from "@/components/NovoItemCatalogoForm";
import { Badge, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Catálogo de serviços", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CatalogoPage() {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const liberado = await empresaTemPlanoPago(session.usuarioId);
  const itens = liberado ? await listCatalogo(session.usuarioId) : [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-extrabold">Catálogo de serviços</h1>
        {!liberado && <Badge tone="muted">Planos Light e Completo</Badge>}
      </div>
      <p className="mt-1 text-sm text-muted">Cadastre uma vez os serviços e os preços da sua empresa e monte propostas em segundos, escolhendo da lista.</p>

      {!liberado ? (
        <div className="mt-6 rounded-xl border border-border bg-surface-alt p-5">
          <p className="text-[14px] font-bold">Como funciona</p>
          <ol className="mt-2 list-decimal pl-5 text-[13px] text-muted">
            <li>Você cadastra seus serviços e preços aqui (ex.: &quot;Recreação por 2 horas – R$ 800&quot;).</li>
            <li>Na proposta, toca em <b className="text-text">Adicionar do meu catálogo</b> e escolhe o serviço.</li>
            <li>Nome e preço entram sozinhos. Você só ajusta a quantidade.</li>
          </ol>
          <p className="mt-3 text-[13px]">O catálogo está disponível nos planos <b>Light</b> e <b>Completo</b>, com assinatura ativa.</p>
          <Link href="/painel" className={`${buttonClass("primary", "sm")} mt-3`}>
            Ver planos
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5">
            <NovoItemCatalogoForm />
          </div>
          {itens.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-border-strong p-6 text-center text-[13px] text-muted">
              Seu catálogo está vazio. Cadastre o primeiro serviço acima e depois use nas propostas.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
              {itens.map((i) => (
                <li key={i.id} className="px-4 py-3">
                  <form action={salvarItemCatalogo} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={i.id} />
                    <input name="nome" defaultValue={i.nome} required maxLength={120} aria-label="Serviço" className="min-w-0 flex-1 basis-56 rounded-md border border-border px-3 py-2 text-[14px]" />
                    <input
                      name="preco"
                      defaultValue={i.preco === null ? "" : i.preco.toFixed(2).replace(".", ",")}
                      inputMode="decimal"
                      aria-label="Preço"
                      placeholder="sem preço"
                      className="w-28 rounded-md border border-border px-3 py-2 text-[14px]"
                    />
                    <BotaoEnviar carregando="..." className={buttonClass("secondary", "sm")}>
                      Salvar
                    </BotaoEnviar>
                    <button formAction={excluirItemCatalogo} className="text-[12.5px] font-semibold text-muted underline hover:text-danger-dark">
                      Excluir
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
