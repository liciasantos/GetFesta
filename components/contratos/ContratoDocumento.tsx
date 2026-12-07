import {
  CATEGORIAS_CONTRATO,
  dataPorExtenso,
  montarTexto,
  ordinal,
  valoresDosCampos,
  type CategoriaContrato,
  type Clausula,
  type DadosContrato,
  type DadosEmpresaContrato,
} from "@/lib/contratos";

function Texto({ texto, valores }: { texto: string; valores: Record<string, string> }) {
  return (
    <>
      {montarTexto(texto, valores).map((p, i) =>
        p.campo ? (
          <span
            key={i}
            className={p.vazio ? "rounded bg-note-bg px-0.5 text-note-text print:bg-transparent print:text-inherit" : "font-semibold"}
          >
            {p.texto}
          </span>
        ) : (
          <span key={i}>{p.texto}</span>
        )
      )}
    </>
  );
}

/** O contrato pronto: logo e dados da empresa no topo, partes, cláusulas
 * numeradas e assinaturas. Usado na prévia ao vivo e na impressão (PDF). */
export default function ContratoDocumento({
  empresa,
  dados,
  clausulas,
  categoria,
  hoje,
}: {
  empresa: DadosEmpresaContrato;
  dados: DadosContrato;
  clausulas: Clausula[];
  categoria: CategoriaContrato;
  hoje: Date;
}) {
  const valores = valoresDosCampos(dados, empresa);
  const nomeEmpresa = empresa.razaoSocial || empresa.nomeFantasia;
  const cidade = empresa.foro || "";
  return (
    <article className="contrato-doc rounded-md bg-white p-6 text-[13px] leading-relaxed text-[#1f2933] shadow-card sm:p-10 print:rounded-none print:p-0 print:shadow-none">
      <header className="flex items-center gap-4 border-b-2 border-accent-strong pb-4">
        {empresa.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={empresa.logoUrl} alt={`Logo ${empresa.nomeFantasia}`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-2xl font-extrabold text-accent-dark">
            {empresa.nomeFantasia[0]?.toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="font-display text-base font-extrabold">{nomeEmpresa}</p>
          <p className="text-[11.5px] text-muted">
            CNPJ {empresa.cnpj}
            {empresa.endereco ? ` · ${empresa.endereco}` : ""}
          </p>
        </div>
      </header>

      <h2 className="mt-5 text-center font-display text-[15px] font-extrabold">{CATEGORIAS_CONTRATO[categoria].titulo}</h2>

      <p className="mt-4">
        <b>CONTRATADA:</b> {nomeEmpresa}, inscrita no CNPJ {empresa.cnpj}
        {empresa.endereco ? `, com sede em ${empresa.endereco}` : ""}
        {empresa.representante ? `, representada por ${empresa.representante}` : ""}.
      </p>
      <p className="mt-2">
        <b>CONTRATANTE:</b>{" "}
        {dados.clienteNome.trim() ? <span className="font-semibold">{dados.clienteNome.trim()}</span> : <span className="rounded bg-note-bg px-0.5 text-note-text print:bg-transparent print:text-inherit">[Nome do cliente]</span>}
        {dados.clienteCpf.trim() ? `, CPF ${dados.clienteCpf.trim()}` : ""}
        {dados.clienteEndereco.trim() ? `, residente em ${dados.clienteEndereco.trim()}` : ""}
        {dados.clienteWhatsapp.trim() ? `, contato ${dados.clienteWhatsapp.trim()}` : ""}.
      </p>
      <p className="mt-2">As partes acima combinam o seguinte:</p>

      {clausulas.map((c, i) => (
        <section key={c.id} className="mt-4 break-inside-avoid">
          <p className="whitespace-pre-line">
            <b>
              Cláusula {ordinal(i + 1)}. {c.titulo}.
            </b>{" "}
            <Texto texto={c.texto} valores={valores} />
          </p>
        </section>
      ))}

      <p className="mt-6">
        E, por estarem de acordo, as partes assinam este contrato em duas vias.
      </p>
      <p className="mt-2">
        {cidade ? `${cidade}, ` : ""}
        {dataPorExtenso(hoje)}.
      </p>

      <div className="mt-12 grid break-inside-avoid grid-cols-2 gap-10 text-[12px]">
        <div className="border-t border-[#1f2933] pt-1.5">
          {nomeEmpresa}
          <br />
          <span className="text-muted">CONTRATADA</span>
        </div>
        <div className="border-t border-[#1f2933] pt-1.5">
          {dados.clienteNome.trim() || "Nome do cliente"}
          <br />
          <span className="text-muted">CONTRATANTE</span>
        </div>
      </div>
    </article>
  );
}
