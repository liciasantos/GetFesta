"use client";

import Link from "next/link";
import { useProfissionalTab } from "@/components/ProfissionalTabs";
import { TABS } from "@/lib/profissional-tabs";
import NavBadge from "@/components/NavBadge";

// mesma lista e ordem da barra do celular (Início primeiro)
const ITENS = TABS;

/** Navegação lateral do catálogo profissional, só em telas grandes (`lg:`) -
 * mesmo padrão visual de components/painel/PainelSidebar.tsx (empresa), mas
 * troca de seção via estado (setTab) em vez de rota, já que aqui é tudo uma
 * página só (ver components/ProfissionalTabs.tsx). No mobile a navegação
 * continua sendo só a barra fixa do rodapé (MobileTabBar, dentro do próprio
 * ProfissionalTabs.tsx), com os mesmos itens. */
export default function ProfissionalPainelSidebar() {
  const { tab, setTab, vagasBadge } = useProfissionalTab();

  return (
    <nav className="sticky top-6 hidden w-[230px] shrink-0 flex-col gap-1 lg:flex" aria-label="Navegação do catálogo profissional">
      {ITENS.map((item) => {
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-bold transition-colors ${
              active ? "bg-accent-soft text-accent-dark" : "text-muted hover:bg-surface-alt hover:text-text"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[19px] w-[19px] shrink-0"
              dangerouslySetInnerHTML={{ __html: item.icon }}
            />
            {item.label}
            {item.id === "vagas" && <NavBadge count={vagasBadge} rotulo={["novidade em vagas", "novidades em vagas"]} />}
          </button>
        );
      })}
      <Link
        href="/moedas"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-bold text-muted transition-colors hover:bg-surface-alt hover:text-text"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px] shrink-0" dangerouslySetInnerHTML={{ __html: `<circle cx="12" cy="12" r="8.5"/><path d="m12 7.5 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z"/>` }} />
        Guilda e moedas
      </Link>
    </nav>
  );
}
