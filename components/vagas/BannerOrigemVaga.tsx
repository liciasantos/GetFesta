/** Explica, em linguagem simples, de onde vieram os dados da vaga criada a partir de um contrato ou proposta. */
export default function BannerOrigemVaga({ origem, preenchido, falta }: { origem: "contrato" | "proposta"; preenchido: string[]; falta: string[] }) {
  const doSeu = origem === "contrato" ? "do seu contrato" : "da sua proposta";
  const seu = origem === "contrato" ? "Seu contrato" : "Sua proposta";
  return (
    <section aria-label="Vaga criada a partir da festa" className="mt-5 rounded-2xl border border-accent-soft-2 bg-accent-soft/50 p-4 sm:p-5">
      <p className="text-[14.5px] font-extrabold text-accent-dark">✨ Pegamos os dados da festa {doSeu} para você não digitar tudo de novo</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-ok">✓ Já veio preenchido</p>
          {preenchido.length > 0 ? (
            <ul className="mt-1.5 flex flex-col gap-1 text-[13px]">
              {preenchido.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[13px] text-muted">{seu} ainda não tem os dados da festa. Preencha abaixo.</p>
          )}
        </div>
        <div>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-note-text">✏️ Falta você conferir</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-[13px]">
            {falta.map((f) => (
              <li key={f}>• {f}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-3 rounded-lg bg-white/70 px-3 py-2 text-[12.5px] leading-snug text-muted">
        🔒 <b className="text-text">Não copiamos</b> o nome, o CPF, o telefone nem o valor do seu cliente: a vaga é vista pelos profissionais. Revise o texto antes de publicar.
      </p>
    </section>
  );
}
