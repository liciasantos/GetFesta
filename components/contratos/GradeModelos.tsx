import { buttonClass } from "@/components/ui";
import BotaoEnviar from "@/components/BotaoEnviar";
import type { CategoriaContrato } from "@/lib/contratos";

type Info = { nome: string; resumo: string };

/** Modelos de contrato/proposta: primeiro os do tipo de trabalho da empresa
 * (mais o básico), os demais ficam recolhidos em "Ver outros modelos". */
export default function GradeModelos({
  action,
  info,
  destaque,
  outros,
  noLimite,
  extras,
}: {
  action: (formData: FormData) => void | Promise<void>;
  info: Record<CategoriaContrato, Info>;
  destaque: CategoriaContrato[];
  outros: CategoriaContrato[];
  noLimite: boolean;
  /** cartões antes dos modelos (ex.: "meus modelos" salvos) */
  extras?: React.ReactNode;
}) {
  const cartao = (k: CategoriaContrato, sugerido: boolean) => (
    <form key={k} action={action} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
      <input type="hidden" name="modelo" value={k} />
      {sugerido && k !== "generico" && <span className="text-[11px] font-extrabold uppercase tracking-wide text-accent-dark">Para o seu trabalho</span>}
      {k === "generico" && <span className="text-[11px] font-extrabold uppercase tracking-wide text-muted-2">Básico</span>}
      <h3 className="text-[15px] font-extrabold leading-tight">{info[k].nome}</h3>
      <p className="text-[12.5px] text-muted">{info[k].resumo}</p>
      <BotaoEnviar disabled={noLimite} carregando="Criando..." className={`${buttonClass("secondary", "sm")} mt-auto self-start`}>
        Usar este modelo
      </BotaoEnviar>
    </form>
  );

  return (
    <>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {extras}
        {destaque.map((k) => cartao(k, true))}
      </div>
      {outros.length > 0 && (
        <details className="mt-4 rounded-xl border border-border bg-surface p-4">
          <summary className="cursor-pointer text-[13.5px] font-bold">Ver outros modelos ({outros.length})</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{outros.map((k) => cartao(k, false))}</div>
        </details>
      )}
    </>
  );
}
