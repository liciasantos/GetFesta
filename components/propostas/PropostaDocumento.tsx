import { dataBR, formatarTelefone, lerValor, moeda, montarTexto, type CategoriaContrato, type DadosEmpresaContrato } from "@/lib/contratos";
import { AVISO_PROPOSTA, CATEGORIAS_PROPOSTA, calcularTotais, valoresDaProposta, type DadosProposta, type ItemProposta, type Secao } from "@/lib/propostas";

function Texto({ texto, valores }: { texto: string; valores: Record<string, string> }) {
  return (
    <>
      {montarTexto(texto, valores).map((p, i) =>
        p.campo ? (
          <span key={i} className={p.vazio ? "rounded bg-note-bg px-0.5 text-note-text" : "font-semibold"}>
            {p.texto}
          </span>
        ) : (
          <span key={i}>{p.texto}</span>
        )
      )}
    </>
  );
}

const limparInstagram = (v: string) => {
  const t = v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/$/, "");
  return t ? (t.startsWith("@") ? t : `@${t}`) : "";
};

function Contato({ rotulo, valor }: { rotulo: string; valor: string }) {
  if (!valor.trim()) return null;
  return (
    <div className="min-w-0 text-[10px] uppercase leading-tight tracking-wide">
      <p className="font-bold">{rotulo}</p>
      <p className="break-words">{valor}</p>
    </div>
  );
}

/** Prévia da proposta na tela: mesma estrutura do PDF (lib/proposta-pdf.tsx). */
export default function PropostaDocumento({
  empresa,
  categoria,
  dados,
  itens,
  secoes,
  hoje,
}: {
  empresa: DadosEmpresaContrato;
  categoria: CategoriaContrato;
  dados: DadosProposta;
  itens: ItemProposta[];
  secoes: Secao[];
  hoje: Date;
}) {
  const valores = valoresDaProposta(dados, itens, empresa);
  const totais = calcularTotais(itens, dados.desconto);
  const nomeEmpresa = empresa.nomeFantasia || empresa.razaoSocial;
  const site = empresa.site.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const itensVisiveis = itens.filter((i) => i.descricao.trim() !== "" || i.valorUnit.trim() !== "");
  const resumo: Array<[string, string]> = [
    ["Data do evento", valores.data_evento],
    ["Horário", valores.horario],
    ["Local", valores.local_evento],
    ["Convidados", valores.convidados],
  ];

  return (
    <article className="rounded-md bg-white p-6 text-[12.5px] leading-relaxed text-[#1b1f24] shadow-card sm:p-9">
      <header className="flex flex-wrap items-start justify-between gap-4">
        {empresa.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={empresa.logoUrl} alt={`Logo ${empresa.nomeFantasia}`} className="h-12 w-12 shrink-0 rounded-md object-contain" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-xl font-extrabold text-accent-dark">
            {nomeEmpresa[0]?.toUpperCase()}
          </div>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Contato rotulo="Instagram" valor={limparInstagram(empresa.instagram)} />
          <Contato rotulo="Site" valor={site} />
          <Contato rotulo="Telefone" valor={formatarTelefone(empresa.telefone)} />
        </div>
      </header>

      <h2 className="mt-8 font-display text-[24px] font-extrabold uppercase leading-[1.05] tracking-tight">{CATEGORIAS_PROPOSTA[categoria].titulo}</h2>
      <p className="mt-1.5 text-[12px] text-muted">
        Para{" "}
        {dados.clienteNome.trim() ? <b className="text-[#1b1f24]">{dados.clienteNome.trim()}</b> : <span className="rounded bg-note-bg px-0.5 text-note-text">[Nome do cliente]</span>} · emitida em{" "}
        {hoje.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
        {dados.validade ? ` · válida até ${dataBR(dados.validade)}` : ""}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 rounded-md bg-[#f6efe9] p-3.5">
        {resumo.map(([rotulo, valor]) =>
          valor ? (
            <div key={rotulo}>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted">{rotulo}</p>
              <p>{valor}</p>
            </div>
          ) : null
        )}
        {resumo.every(([, v]) => !v) && <p className="col-span-2 text-muted">Preencha os dados do evento para aparecerem aqui.</p>}
      </div>

      <h3 className="mt-6 text-[12px] font-extrabold uppercase">Itens e valores</h3>
      <div className="mt-1.5 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#1b1f24] text-[9.5px] uppercase tracking-wide text-muted">
              <th className="py-1 pr-2 font-bold">Descrição</th>
              <th className="px-2 py-1 text-right font-bold">Qtd.</th>
              <th className="px-2 py-1 text-right font-bold">Valor unit.</th>
              <th className="py-1 pl-2 text-right font-bold">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {itensVisiveis.map((i) => {
              const unit = lerValor(i.valorUnit);
              const linha = totais.linhas.find((l) => l.id === i.id);
              return (
                <tr key={i.id} className="border-b border-[#e3e7ec] align-top">
                  <td className="py-1.5 pr-2">{i.descricao || "-"}</td>
                  <td className="px-2 py-1.5 text-right">{i.quantidade.trim() || "1"}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right">{unit !== null ? moeda(unit) : "a combinar"}</td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right">{linha?.subtotal != null ? moeda(linha.subtotal) : "-"}</td>
                </tr>
              );
            })}
            {itensVisiveis.length === 0 && (
              <tr>
                <td colSpan={4} className="py-3 text-muted">
                  Adicione os itens da proposta.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="ml-auto mt-3 w-full max-w-[250px] text-[12.5px]">
        {totais.desconto > 0 && (
          <>
            <p className="flex justify-between py-0.5">
              <span>Subtotal</span>
              <span>{moeda(totais.subtotal)}</span>
            </p>
            <p className="flex justify-between py-0.5">
              <span>Desconto</span>
              <span>- {moeda(totais.desconto)}</span>
            </p>
          </>
        )}
        <p className="mt-1 flex justify-between rounded bg-[#1b1f24] px-2.5 py-1.5 text-[14px] font-extrabold text-white">
          <span>Total</span>
          <span>{moeda(totais.total)}</span>
        </p>
      </div>

      {secoes.map((c) => (
        <section key={c.id} className="mt-5 break-inside-avoid">
          <h3 className="text-[12px] font-extrabold uppercase">{c.titulo}</h3>
          <p className="mt-1 whitespace-pre-line">
            <Texto texto={c.texto} valores={valores} />
          </p>
        </section>
      ))}

      <div className="mt-7">
        <p>Ficamos à disposição para qualquer ajuste. Será um prazer fazer parte do seu evento!</p>
        <p className="mt-1.5 font-extrabold">{nomeEmpresa}</p>
        {empresa.telefone.trim() && <p className="text-muted">{formatarTelefone(empresa.telefone)}</p>}
      </div>

      <footer className="mt-8 border-t border-[#cfd5dc] pt-2">
        <p className="text-[10.5px] font-bold tracking-wide">getfesta.com.br</p>
        <p className="mt-1 text-justify text-[9px] leading-snug text-muted">{AVISO_PROPOSTA}</p>
      </footer>
    </article>
  );
}
