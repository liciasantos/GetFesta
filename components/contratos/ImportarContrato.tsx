"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui";

const MAX_MB = 4;

/** Envia o contrato (Word ou PDF) e abre o rascunho já separado em cláusulas. */
export default function ImportarContrato() {
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const arquivo = campo.current?.files?.[0];
    if (!arquivo) {
      setErro("Escolha um arquivo Word (.docx) ou PDF.");
      return;
    }
    if (arquivo.size > MAX_MB * 1024 * 1024) {
      setErro(`O arquivo passa de ${MAX_MB} MB. Envie uma versão menor.`);
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      const dados = new FormData();
      dados.append("arquivo", arquivo);
      const resp = await fetch("/api/contratos/importar", { method: "POST", body: dados });
      const json = (await resp.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!resp.ok || !json.id) {
        setErro(json.error ?? "Não foi possível importar. Tente de novo.");
        setEnviando(false);
        return;
      }
      router.push(`/painel/contratos/${json.id}?importado=1`);
    } catch {
      setErro("Falha de conexão ao enviar o arquivo. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={campo}
          type="file"
          accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          id="arquivo-contrato"
          onChange={(e) => {
            setNome(e.target.files?.[0]?.name ?? "");
            setErro(null);
          }}
        />
        <label htmlFor="arquivo-contrato" className={`${buttonClass("secondary", "sm")} cursor-pointer`}>
          Escolher arquivo
        </label>
        <span className="min-w-0 truncate text-[13px] text-muted">{nome || "Word (.docx) ou PDF com texto, até 4 MB"}</span>
        <button type="button" onClick={enviar} disabled={enviando || !nome} className={buttonClass("primary", "sm")}>
          {enviando ? "Lendo o contrato..." : "Importar e revisar"}
        </button>
      </div>
      {erro && (
        <p role="alert" className="text-[13px] font-semibold text-danger-dark">
          {erro}
        </p>
      )}
    </div>
  );
}
