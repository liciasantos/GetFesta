import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listAvaliacoesEmpresaAdmin } from "@/lib/data/avaliacoes-empresa";
import { Badge } from "@/components/ui";
import { Estrelas } from "@/components/Icon";
import OcultarComentarioButton from "@/components/admin/OcultarComentarioButton";

export const dynamic = "force-dynamic";

export default async function AdminAvaliacoesEmpresasPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const lista = await listAvaliacoesEmpresaAdmin();

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/admin" className="text-[12.5px] font-bold text-accent-dark underline">
        ← Painel administrativo
      </Link>
      <h1 className="mt-3 text-xl font-extrabold">Avaliações de empresas por profissionais</h1>
      <p className="mt-1 text-sm text-muted">
        Feitas pelo profissional selecionado, depois do evento. Só profissionais veem, sem o nome de quem avaliou; a empresa
        não vê. Aqui você vê quem escreveu e pode ocultar um comentário fora das regras (a nota continua contando).
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {lista.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-[13px] text-muted">Nenhuma avaliação ainda.</p>
        )}
        {lista.map((a) => (
          <article key={a.id} className="rounded-xl border border-border bg-surface p-4">
            <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
              <b className="text-[14px]">{a.empresa_nome}</b>
              <Estrelas nota={a.nota} />
              {a.oculto && <Badge tone="muted">Comentário oculto</Badge>}
              <span className="ml-auto text-muted-2">{a.quando}</span>
            </header>
            <p className="mt-1 text-[12.5px] text-muted">
              Por {a.profissional_nome}
              {a.categoria_nome && ` (${a.categoria_nome})`}
            </p>
            {a.comentario && (
              <p className={`mt-2 whitespace-pre-wrap break-words text-[14px] ${a.oculto ? "text-muted line-through" : ""}`}>
                {a.comentario}
              </p>
            )}
            {a.comentario && (
              <div className="mt-3">
                <OcultarComentarioButton id={a.id} oculto={a.oculto} />
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
