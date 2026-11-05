import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAnuncioAdmin } from "@/lib/data/anuncios";
import AnuncioForm from "@/components/admin/AnuncioForm";

export const dynamic = "force-dynamic";

export default async function EditarAnuncioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  const { id } = await params;
  const anuncio = await getAnuncioAdmin(id);
  if (!anuncio) notFound();

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/admin/anuncios"
        className="text-[12.5px] font-bold text-accent-dark underline"
      >
        ← Anúncios pagos
      </Link>
      <h1 className="mt-3 text-xl font-extrabold">Editar anúncio</h1>
      <AnuncioForm anuncio={anuncio} />
    </div>
  );
}
