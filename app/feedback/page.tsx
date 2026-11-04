import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import FeedbackForm from "@/components/feedback/FeedbackForm";

export const metadata: Metadata = {
  title: "Enviar feedback",
  robots: { index: false },
};

const INICIO_POR_PERFIL: Record<string, string> = {
  cliente: "/meus-pedidos",
  empresa: "/painel",
  profissional: "/perfil-profissional",
};

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  if (!session) redirect("/entrar");
  if (session.tipo === "admin") redirect("/admin/feedbacks");

  const de = typeof sp.de === "string" && sp.de.startsWith("/") && !sp.de.startsWith("//") ? sp.de.slice(0, 300) : null;
  const voltarPara = de ?? INICIO_POR_PERFIL[session.tipo] ?? "/";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-[24px] font-extrabold sm:text-[28px]">Ajude a melhorar a GetFesta</h1>
      <p className="mb-6 mt-1.5 text-[14.5px] text-muted">
        Achou algo confuso, teve um problema ou tem uma ideia? Conta pra gente: toda mensagem é lida pela equipe.
      </p>
      <FeedbackForm pagina={de} voltarPara={voltarPara} />
    </div>
  );
}
