import Link from "next/link";
import { Icon } from "@/components/Icon";
import { buttonClass } from "@/components/ui";
import type { ItemPerfilEmpresa } from "@/lib/data/empresas";

/** "Seu perfil está X% completo" no painel da empresa. Some quando está 100%. */
export default function PerfilCompletoEmpresa({ itens, className = "" }: { itens: ItemPerfilEmpresa[]; className?: string }) {
  if (itens.length === 0) return null;
  const feitos = itens.filter((i) => i.feito).length;
  const pct = Math.round((feitos / itens.length) * 100);
  if (pct === 100) return null;

  return (
    <section aria-labelledby="perfil-completo-empresa" className={`flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="perfil-completo-empresa" className="font-display text-[17px] font-extrabold">
          Seu perfil está {pct}% completo
        </h2>
        <span className="font-display font-extrabold text-accent-dark">{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-alt" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Perfil completo">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[13px] text-muted">Perfis completos aparecem melhor nas buscas e passam mais confiança para quem contrata.</p>
      <ul className="grid gap-1.5 text-[14px] sm:grid-cols-2">
        {itens.map((i) => (
          <li key={i.rotulo} className="flex items-center gap-2.5">
            {i.feito ? (
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-ok text-white">
                <Icon name="check" className="h-3 w-3" />
              </span>
            ) : (
              <span className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-border-strong" aria-hidden="true" />
            )}
            <span className={i.feito ? "text-muted" : "font-semibold"}>
              {i.rotulo}
              {!i.feito && i.detalhe && <span className="font-normal text-muted"> ({i.detalhe})</span>}
              {i.feito && <span className="sr-only"> (feito)</span>}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/painel/perfil" className={`${buttonClass("ghost", "md")} w-full justify-center sm:w-auto sm:self-start`}>
        Completar perfil
      </Link>
    </section>
  );
}
