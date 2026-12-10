"use client";

import { buttonClass } from "@/components/ui";
import { registrarCompartilhamentoVaga } from "@/lib/actions/moedas";
import { toast } from "@/lib/toast";
import { abrirLinkExterno } from "@/lib/abrir-link";

/** Moeda por compartilhar (só quem participa ganha; o servidor aplica os limites). */
async function contarMoeda(vagaId: string) {
  try {
    const { ganhou, motivo } = await registrarCompartilhamentoVaga(vagaId);
    if (ganhou > 0) {
      toast(`+${ganhou} moeda GetFesta por divulgar!`);
      return;
    }
    // só explica quando a pessoa participa e podia esperar a moeda
    if (motivo === "email") toast("Confirme o e-mail da sua conta para ganhar moedas ao compartilhar.", "erro");
    else if (motivo === "limite_dia") toast("Você já ganhou as 3 moedas de compartilhar de hoje. Volte amanhã!");
    else if (motivo === "limite_mes") toast("Você atingiu o limite de moedas por compartilhar neste mês.");
    else if (motivo === "ja_ganhou") toast("Você já ganhou moeda por esta vaga. Compartilhe outra vaga para ganhar mais.");
  } catch {
    // sem moeda não atrapalha o compartilhamento
  }
}

export default function CompartilharVagaButton({
  vagaId,
  mensagem,
  variant = "secondary",
}: {
  vagaId: string;
  mensagem: string;
  variant?: "primary" | "secondary";
}) {
  async function compartilhar() {
    const url = `${window.location.origin}/vaga/${vagaId}`;
    const texto = `${mensagem}\n\n${url}`;

    if (navigator.share) {
      try {
        await navigator.share({ text: texto, url });
        void contarMoeda(vagaId);
        return;
      } catch {
        // usuário cancelou o compartilhamento nativo - não faz nada
        return;
      }
    }

    // sem suporte a compartilhamento nativo (a maioria dos desktops) -
    // abre direto o WhatsApp com a mensagem pronta (wa.me sem número deixa
    // a pessoa escolher com quem falar, ver https://faq.whatsapp.com).
    abrirLinkExterno(`https://wa.me/?text=${encodeURIComponent(texto)}`);
    void contarMoeda(vagaId);
  }

  return (
    <button type="button" onClick={compartilhar} className={buttonClass(variant, "sm")}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
      >
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
      Compartilhar vaga
    </button>
  );
}
