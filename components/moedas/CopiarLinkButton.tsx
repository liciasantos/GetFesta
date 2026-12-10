"use client";

import { toast } from "@/lib/toast";
import { abrirLinkExterno } from "@/lib/abrir-link";

export default function CopiarLinkButton({ link }: { link: string }) {
  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copiado!");
    } catch {
      toast("Não foi possível copiar. Selecione e copie o link.", "erro");
    }
  }
  async function compartilhar() {
    const texto = `Conheça o GetFesta, onde fornecedores e profissionais de festa se encontram: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: texto, url: link });
      } catch {
        // cancelado
      }
      return;
    }
    abrirLinkExterno(`https://wa.me/?text=${encodeURIComponent(texto)}`);
  }
  const base = "rounded-full px-4 py-2 text-[13px] font-bold transition-transform active:scale-[0.97]";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copiar} className={`${base} bg-accent text-white`}>
        Copiar link
      </button>
      <button type="button" onClick={compartilhar} className={`${base} border border-border bg-surface text-text`}>
        Compartilhar
      </button>
    </div>
  );
}
