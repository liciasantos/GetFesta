import {
  AVISO_GETFESTA,
  CATEGORIAS_CONTRATO,
  dataPorExtenso,
  formatarTelefone,
  montarTexto,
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

function IconeInstagram() {
  return (
    <svg viewBox="0 0 12 12" className="mr-1 h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.1} aria-hidden>
      <rect x="0.8" y="0.8" width="10.4" height="10.4" rx="3.2" />
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="9" cy="3" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Contato({ rotulo, valor, icone }: { rotulo: string; valor: string; icone?: React.ReactNode }) {
  if (!valor.trim()) return null;
  return (
    <div className="min-w-0 text-[10px] uppercase leading-tight tracking-wide">
      <p className="flex items-center font-bold">
        {icone}
        {rotulo}
      </p>
      <p className="break-words">{valor}</p>
    </div>
  );
}

const limparInstagram = (v: string) => {
  const t = v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/$/, "");
  return t ? (t.startsWith("@") ? t : `@${t}`) : "";
};

/** A prévia do contrato na tela: mesma diagramação do PDF (logo e contatos no topo,
 * título e partes à esquerda, cláusulas numeradas à direita) e o aviso da GetFesta
 * no rodapé. O PDF de verdade é gerado no servidor (lib/contrato-pdf.tsx). */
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
  const cliente = dados.clienteNome.trim();
  const site = empresa.site.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");

  return (
    <article className="contrato-doc rounded-md bg-white p-6 text-[12.5px] leading-relaxed text-[#1b1f24] shadow-card sm:p-9">
      <header className="flex flex-wrap items-start justify-between gap-4">
        {empresa.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={empresa.logoUrl} alt={`Logo ${empresa.nomeFantasia}`} className="h-12 w-12 shrink-0 rounded-md object-contain" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-xl font-extrabold text-accent-dark">
            {empresa.nomeFantasia[0]?.toUpperCase()}
          </div>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Contato rotulo="Instagram" valor={limparInstagram(empresa.instagram)} icone={<IconeInstagram />} />
          <Contato rotulo="Site" valor={site} />
          <Contato rotulo="Telefone" valor={formatarTelefone(empresa.telefone)} />
        </div>
      </header>

      <div className="mt-8 sm:grid sm:grid-cols-[30%_1fr] sm:gap-6">
        <div>
          <h2 className="font-display text-[17px] font-extrabold uppercase leading-[1.08]">{CATEGORIAS_CONTRATO[categoria].titulo}</h2>
          <p className="mt-5 text-[9.5px] font-bold uppercase tracking-wide">Contratada</p>
          <p className="text-[11px] uppercase leading-snug">
            {nomeEmpresa}
            <br />
            CNPJ {empresa.cnpj}
          </p>
          <p className="mt-4 text-[9.5px] font-bold uppercase tracking-wide">Contratante</p>
          <p className="text-[11px] uppercase leading-snug">
            {cliente || <span className="rounded bg-note-bg px-0.5 normal-case text-note-text">[Nome do cliente]</span>}
            {dados.clienteCpf.trim() ? (
              <>
                <br />
                CPF {dados.clienteCpf.trim()}
              </>
            ) : null}
          </p>
        </div>

        <div className="mt-6 sm:mt-0">
          <p className="text-justify">
            <b>CONTRATADA:</b> {nomeEmpresa}, inscrita no CNPJ {empresa.cnpj}
            {empresa.endereco ? `, com sede em ${empresa.endereco}` : ""}
            {empresa.representante ? `, representada por ${empresa.representante}` : ""}.
            <br />
            <b>CONTRATANTE:</b>{" "}
            {cliente ? <span className="font-semibold">{cliente}</span> : <span className="rounded bg-note-bg px-0.5 text-note-text">[Nome do cliente]</span>}
            {dados.clienteCpf.trim() ? `, CPF ${dados.clienteCpf.trim()}` : ""}
            {dados.clienteEndereco.trim() ? `, residente em ${dados.clienteEndereco.trim()}` : ""}
            {dados.clienteWhatsapp.trim() ? `, contato ${dados.clienteWhatsapp.trim()}` : ""}.
            <br />
            As partes acima combinam o seguinte:
          </p>

          {clausulas.map((c, i) => (
            <section key={c.id} className="mt-4 break-inside-avoid">
              <h3 className="text-[12px] font-extrabold uppercase">
                {i + 1}. {c.titulo}
              </h3>
              <p className="mt-0.5 whitespace-pre-line text-justify">
                <Texto texto={c.texto} valores={valores} />
              </p>
            </section>
          ))}

          <p className="mt-6 text-justify">E, por estarem de acordo, as partes assinam este contrato em duas vias.</p>
          <p className="mt-1">
            {cidade ? `${cidade}, ` : ""}
            {dataPorExtenso(hoje)}.
          </p>

          <div className="mt-10 grid break-inside-avoid grid-cols-2 gap-8 text-[11.5px]">
            <div className="border-t border-[#1b1f24] pt-1.5">
              {nomeEmpresa}
              <br />
              <span className="text-[9.5px] uppercase tracking-wide text-muted">Contratada</span>
            </div>
            <div className="border-t border-[#1b1f24] pt-1.5">
              {cliente || "Nome do cliente"}
              <br />
              <span className="text-[9.5px] uppercase tracking-wide text-muted">Contratante</span>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 border-t border-[#cfd5dc] pt-2">
        <p className="text-[10.5px] font-bold tracking-wide">getfesta.com.br</p>
        <p className="mt-1 text-justify text-[9px] leading-snug text-muted">{AVISO_GETFESTA}</p>
      </footer>
    </article>
  );
}
