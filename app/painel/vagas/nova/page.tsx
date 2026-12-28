import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listCidades } from "@/lib/data/geo";
import { listCategoriasProfissionais } from "@/lib/data/profissionais";
import { getVagaDaEmpresa } from "@/lib/data/vagas";
import { getModeloVaga, listModelosVaga } from "@/lib/data/vaga-modelos";
import { inicialDaVaga } from "@/lib/vaga-inicial";
import { excluirModeloVaga } from "@/lib/actions/vaga-modelos";
import { empresaTemPlanoPago } from "@/lib/data/contratos";
import BotaoEnviar from "@/components/BotaoEnviar";
import NovaVagaForm from "./NovaVagaForm";

export const dynamic = "force-dynamic";

export default async function NovaVagaPage({ searchParams }: { searchParams: Promise<{ repetir?: string; modelo?: string }> }) {
  const session = await getSession();
  if (!session || session.tipo !== "empresa") redirect("/entrar?tipo=empresa");
  const sp = await searchParams;

  const pago = await empresaTemPlanoPago(session.usuarioId);
  const [cidades, categorias, modelos] = await Promise.all([listCidades(), listCategoriasProfissionais(), pago ? listModelosVaga(session.usuarioId) : Promise.resolve([])]);

  // preenche tudo, menos a data: repetir uma vaga ou usar um modelo salvo
  let inicial = null;
  let aviso: string | null = null;
  if (sp.repetir) {
    const v = /^[0-9a-f-]{36}$/i.test(sp.repetir) ? await getVagaDaEmpresa(sp.repetir, session.usuarioId) : null;
    if (v) {
      inicial = inicialDaVaga(v);
      aviso = `Repetindo a vaga "${v.titulo || v.categoria_nome}". Escolha a nova data (ou várias) e publique.`;
    }
  } else if (sp.modelo && pago) {
    const m = await getModeloVaga(sp.modelo, session.usuarioId);
    if (m) {
      inicial = m.dados;
      aviso = `Usando o modelo "${m.nome}". Escolha a data (ou várias) e publique.`;
    }
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Publicar vaga para profissional</h1>
        <Link href="/painel/vagas" className="text-[12.5px] font-bold text-accent-dark underline">
          ← Minhas vagas
        </Link>
      </div>
      <p className="text-sm text-muted">
        Profissionais compatíveis com a função e a cidade veem essa vaga no catálogo deles e podem se candidatar.
      </p>

      {modelos.length > 0 && (
        <section className="mt-5 rounded-xl border border-border bg-surface p-4" aria-labelledby="modelos-vaga">
          <h2 id="modelos-vaga" className="text-[13px] font-extrabold">
            Seus modelos de vaga
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">Toque em um modelo para publicar de novo, só escolhendo a data.</p>
          <ul className="mt-2.5 flex flex-col gap-2">
            {modelos.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-surface-alt px-3 py-2">
                <Link href={`/painel/vagas/nova?modelo=${m.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-bold hover:underline">
                  {m.nome}
                </Link>
                <form action={excluirModeloVaga}>
                  <input type="hidden" name="id" value={m.id} />
                  <BotaoEnviar carregando="..." className="text-[12px] font-semibold text-muted underline hover:text-danger-dark">
                    Excluir
                  </BotaoEnviar>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aviso && (
        <p className="mt-5 rounded-lg border border-accent-soft-2 bg-accent-soft/60 px-4 py-3 text-[13px] font-semibold text-accent-dark">{aviso}</p>
      )}

      <div className="mt-6 rounded-xl border border-border bg-surface p-5">
        <NovaVagaForm key={sp.repetir ?? sp.modelo ?? "nova"} cidades={cidades} categorias={categorias} inicial={inicial ?? undefined} podeVariasDatas={pago} />
      </div>
    </div>
  );
}
