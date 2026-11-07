"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { formatDateBR } from "@/lib/format";
import type { AvaliacaoPendente } from "@/lib/data/avaliacoes-empresa";

const CHAVE = "gf_aval_empresa_depois";
const semAssinatura = () => () => {};

function lerAdiadas(): string {
  try {
    return localStorage.getItem(CHAVE) ?? "";
  } catch {
    return "";
  }
}

/** Convite no painel do profissional: "Como foi trabalhar com X?" depois do
 * evento. "Depois" esconde neste aparelho (a vaga continua com o botão
 * "Avaliar empresa" na lista de vagas concluídas). */
export default function AvaliacaoPendenteCard({ pendentes }: { pendentes: AvaliacaoPendente[] }) {
  // no servidor conta como tudo adiado: nada pisca antes de ler o aparelho
  const adiadasTexto = useSyncExternalStore(semAssinatura, lerAdiadas, () => "*");
  const [adiadasAgora, setAdiadasAgora] = useState<string[]>([]);

  if (adiadasTexto === "*") return null;
  const adiadas = new Set([...adiadasTexto.split(",").filter(Boolean), ...adiadasAgora]);
  const visiveis = pendentes.filter((p) => !adiadas.has(p.vaga_id));
  if (visiveis.length === 0) return null;
  const p = visiveis[0];

  function depois() {
    const novas = [...adiadas, p.vaga_id];
    try {
      localStorage.setItem(CHAVE, novas.join(","));
    } catch {}
    setAdiadasAgora((a) => [...a, p.vaga_id]);
  }

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-accent-soft-2 bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
          <Icon name="star" className="h-5 w-5" />
        </span>
        <span className="text-[11.5px] font-bold uppercase tracking-wide text-accent-dark">Sua opinião ajuda outros profissionais</span>
      </div>
      <h2 className="font-display text-[19px] font-extrabold leading-snug">Como foi trabalhar com a {p.empresa_nome}?</h2>
      <p className="text-[13.5px] leading-relaxed text-muted">
        {p.titulo?.trim() || p.categoria_nome} · {formatDateBR(p.data_evento)}. Leva 1 minuto e é anônimo: a empresa não vê o que
        você escreveu.
        {visiveis.length > 1 && ` Você tem mais ${visiveis.length - 1} para avaliar em Vagas concluídas.`}
      </p>
      <div className="flex gap-2">
        <Link href={`/perfil-profissional/avaliar/${p.vaga_id}`} className={`${buttonClass("primary")} flex-1 sm:flex-none`}>
          Avaliar a empresa
        </Link>
        <button type="button" onClick={depois} className={buttonClass("secondary")}>
          Depois
        </button>
      </div>
    </div>
  );
}
