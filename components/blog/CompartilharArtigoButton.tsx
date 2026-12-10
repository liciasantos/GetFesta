"use client";

import { buttonClass } from "@/components/ui";
import { registrarCompartilhamentoArtigo } from "@/lib/actions/moedas";
import { toast } from "@/lib/toast";
import { abrirLinkExterno } from "@/lib/abrir-link";

async function contarMoeda(slug: string) {
  try {
    const r = await registrarCompartilhamentoArtigo(slug);
    if (r.ganhou > 0) toast(`+${r.ganhou} moeda GetFesta por divulgar!`);
    else if (r.motivo === "email") toast("Confirme o e-mail da sua conta para ganhar moedas ao compartilhar.", "erro");
    else if (r.limite) toast("Você já ganhou as moedas de blog de hoje. Volte amanhã!");
    else if (r.motivo === "ja_ganhou") toast("Você já ganhou moeda por compartilhar este artigo.");
  } catch {
    // sem moeda não atrapalha o compartilhamento
  }
}

/** Compartilhar o artigo pelo WhatsApp (quem está logado ganha 1 moeda por artigo, uma vez). */
export default function CompartilharArtigoButton({ slug, titulo, variant = "secondary" }: { slug: string; titulo: string; variant?: "primary" | "secondary" }) {
  async function compartilhar() {
    const url = `${window.location.origin}/blog/${slug}`;
    const texto = `${titulo}\n\n${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: texto, url });
        void contarMoeda(slug);
      } catch {
        // cancelou o compartilhamento: sem moeda
      }
      return;
    }
    abrirLinkExterno(`https://wa.me/?text=${encodeURIComponent(texto)}`);
    void contarMoeda(slug);
  }

  return (
    <button type="button" onClick={compartilhar} className={buttonClass(variant, "sm")}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
      Compartilhar no WhatsApp
    </button>
  );
}
