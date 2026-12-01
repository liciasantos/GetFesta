"use client";

import { useState } from "react";
import { agruparCidadesPorMacrorregiao } from "@/lib/estados";
import type { Cidade } from "@/lib/data/geo";

const CAMPO = "rounded-md border border-border bg-surface px-2.5 py-2 text-[16px] sm:text-sm disabled:bg-surface-alt disabled:text-muted-2";

/** Estado + cidade (opcional) da busca de fornecedores. A cidade só abre
 * depois de escolher o estado e lista apenas as cidades dele; sem cidade, a
 * busca traz os fornecedores que atendem o estado inteiro. */
export default function FiltroEstadoCidade({
  estados,
  cidades,
  estadoInicial,
  cidadeInicial,
}: {
  estados: { sigla: string; nome: string }[];
  cidades: Cidade[];
  estadoInicial: string;
  cidadeInicial: string;
}) {
  const [estado, setEstado] = useState(estadoInicial);
  const [cidadeId, setCidadeId] = useState(cidadeInicial);
  const cidadesDoEstado = estado ? cidades.filter((c) => c.estado === estado) : [];

  return (
    <>
      <label className="sr-only" htmlFor="busca-estado">
        Estado
      </label>
      <select
        id="busca-estado"
        name="estado"
        value={estado}
        onChange={(e) => {
          setEstado(e.target.value);
          setCidadeId("");
        }}
        className={CAMPO}
      >
        <option value="">Todos os estados</option>
        {estados.map((e) => (
          <option key={e.sigla} value={e.sigla}>
            {e.nome}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="busca-cidade">
        Cidade (opcional)
      </label>
      <select
        id="busca-cidade"
        name="cidadeId"
        value={cidadeId}
        onChange={(e) => setCidadeId(e.target.value)}
        disabled={!estado}
        className={CAMPO}
      >
        <option value="">{estado ? "Todas as cidades (opcional)" : "Cidade: escolha o estado"}</option>
        {[...agruparCidadesPorMacrorregiao(cidadesDoEstado).entries()].map(([regiao, lista]) => (
          <optgroup key={regiao} label={regiao}>
            {lista.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </>
  );
}
