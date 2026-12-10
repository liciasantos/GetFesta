
import type { Metadata } from "next";
import { getContratoPorToken } from "@/lib/data/contratos";
import { dataHoraBR, emailValido, mascararEmail, mascararTelefone, TEXTO_ACEITE } from "@/lib/assinatura";
import { temSessaoAssinatura } from "@/lib/assinatura-sessao";
import ContratoDocumento from "@/components/contratos/ContratoDocumento";
import AssinarForm from "@/components/contratos/AssinarForm";
import CodigoForm from "@/components/contratos/CodigoForm";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Assinar contrato",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function AssinarPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const achado = await getContratoPorToken(token);
  if (!achado) {
    return (
      <main className="mx-auto max-w-[560px] px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold">Link inválido ou expirado</h1>
        <p className="mt-2 text-[14px] text-muted">Peça um novo link de assinatura à empresa que enviou o contrato.</p>
      </main>
    );
  }
  const { contrato, empresa } = achado;
  const liberado = await temSessaoAssinatura(contrato.id);

  // sem confirmação de código + CPF: nenhum dado do contrato aparece
  if (!liberado) {
    return (
      <main className="mx-auto max-w-[560px] px-4 py-8 sm:py-12">
        <header className="mb-5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-muted-2">Contrato aguardando assinatura</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold">{empresa.nomeFantasia}</h1>
        </header>
        <CodigoForm
          token={token}
          telefoneMascarado={mascararTelefone(contrato.dados.clienteWhatsapp)}
          emailMascarado={emailValido(contrato.dados.clienteEmail) ? mascararEmail(contrato.dados.clienteEmail) : ""}
        />
      </main>
    );
  }

  const assinado = !!contrato.assinadoEm;
  return (
    <main className="mx-auto max-w-[760px] px-4 py-6 sm:py-10">
      <header className="mb-5">
        <p className="text-[12px] font-bold uppercase tracking-wide text-muted-2">Contrato de {empresa.nomeFantasia}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">{assinado ? "Contrato assinado" : "Confira e assine seu contrato"}</h1>
      </header>

      {assinado && contrato.assinadoEm && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-ok bg-ok-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-semibold text-ok">
            Assinado por {contrato.assinatura?.nome} em {dataHoraBR(contrato.assinadoEm)}. A empresa já foi avisada.
          </p>
          <a href={`/api/assinar/${token}/pdf`} download className={buttonClass("primary", "md")}>
            Baixar PDF assinado
          </a>
        </div>
      )}

      <ContratoDocumento empresa={empresa} dados={contrato.dados} clausulas={contrato.clausulas} categoria={contrato.categoria} hoje={contrato.assinadoEm ?? new Date()} />

      {!assinado && (
        <div className="mt-6">
          <AssinarForm token={token} nomeSugerido={contrato.dados.clienteNome} textoAceite={TEXTO_ACEITE} />
        </div>
      )}
    </main>
  );
}
