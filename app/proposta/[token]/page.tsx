import type { Metadata } from "next";
import { getPropostaPorToken } from "@/lib/data/propostas";
import { getDadosEmpresaContrato } from "@/lib/data/contratos";
import { marcarPropostaVisualizada } from "@/lib/actions/propostas-publico";
import { calcularTotais } from "@/lib/propostas";
import { moeda } from "@/lib/contratos";
import PropostaDocumento from "@/components/propostas/PropostaDocumento";
import AceitarPropostaForm from "@/components/propostas/AceitarPropostaForm";

export const metadata: Metadata = {
  title: "Proposta",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="mx-auto max-w-[560px] px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-2 text-[14px] text-muted">{texto}</p>
    </main>
  );
}

export default async function PropostaPublicaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await getPropostaPorToken(token);
  if (!p) return <Aviso titulo="Link inválido" texto="Peça um novo link à empresa que enviou a proposta." />;
  const empresa = await getDadosEmpresaContrato(p.empresaId);
  if (!empresa) return <Aviso titulo="Link inválido" texto="Peça um novo link à empresa que enviou a proposta." />;

  if (p.status === "rascunho") return <Aviso titulo="Proposta indisponível" texto="Essa proposta ainda não foi liberada pela empresa. Fale com ela para receber o link atualizado." />;
  const nomeEmpresa = empresa.nomeFantasia || empresa.razaoSocial;
  const pendente = p.status === "enviada" && !p.aceitaEm && !p.recusadaEm;
  if (pendente && !p.vencida) await marcarPropostaVisualizada(token);

  const total = calcularTotais(p.itens, p.dados.desconto).total;
  const temValor = p.itens.some((i) => i.valorUnit.trim() !== "");

  return (
    <main className="mx-auto max-w-[760px] px-4 py-6 sm:py-10">
      <header className="mb-5">
        <p className="text-[12px] font-bold uppercase tracking-wide text-muted-2">Proposta de {nomeEmpresa}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">
          {p.aceitaEm ? "Proposta aceita" : p.recusadaEm ? "Proposta recusada" : p.vencida ? "Proposta vencida" : p.dados.clienteNome ? `Olá, ${p.dados.clienteNome.split(" ")[0]}! Sua proposta chegou` : "Sua proposta chegou"}
        </h1>
        {pendente && !p.vencida && temValor && (
          <p className="mt-2 text-[14px] text-muted">
            Total: <b className="text-text">{moeda(total)}</b>
            {p.dados.validade ? ` · válida até ${p.dados.validade.split("-").reverse().join("/")}` : ""} ·{" "}
            <a href="#aceite" className="font-bold text-accent-dark underline">
              Aceitar
            </a>
          </p>
        )}
      </header>

      {p.aceitaEm && (
        <div className="mb-5 rounded-xl border border-ok bg-ok-soft p-4 text-[14px] font-semibold text-ok">
          Aceita por {p.aceiteNome} em {p.aceitaEm}. {nomeEmpresa} já foi avisada e vai entrar em contato para os próximos passos.
        </div>
      )}
      {p.recusadaEm && (
        <div className="mb-5 rounded-xl border border-border bg-surface-alt p-4 text-[14px] font-semibold text-muted">
          Você recusou esta proposta em {p.recusadaEm}. Se mudou de ideia, fale com {nomeEmpresa}.
        </div>
      )}
      {p.vencida && !p.aceitaEm && !p.recusadaEm && (
        <div className="mb-5 rounded-xl border border-note-border bg-note-bg p-4 text-[14px] font-semibold text-note-text">
          Esta proposta venceu em {p.dados.validade.split("-").reverse().join("/")}. Fale com {nomeEmpresa} para pedir uma atualizada.
        </div>
      )}

      <PropostaDocumento empresa={empresa} categoria={p.categoria} dados={p.dados} itens={p.itens} secoes={p.secoes} hoje={new Date()} />

      {pendente && !p.vencida && (
        <div className="mt-6">
          <AceitarPropostaForm token={token} empresa={nomeEmpresa} />
        </div>
      )}
    </main>
  );
}
