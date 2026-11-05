import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AnuncioForm from "@/components/admin/AnuncioForm";

export default async function NovoAnuncioPage() {
  const session = await getSession();
  if (!session || session.tipo !== "admin") redirect("/entrar");

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/admin/anuncios"
        className="text-[12.5px] font-bold text-accent-dark underline"
      >
        ← Anúncios pagos
      </Link>
      <h1 className="mt-3 text-xl font-extrabold">Novo anúncio</h1>
      <AnuncioForm />
    </div>
  );
}
