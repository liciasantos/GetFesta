import { query } from "@/lib/db";
import { emailShell, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/google-oauth";
import { CONFIG_CONTATO_WHATSAPP, getConfiguracoesSite } from "@/lib/data/config";
import { buildRenovarDestaqueMailto } from "@/lib/mailto";

/** Valor mensal do Destaque da semana mostrado no e-mail de renovação. */
export const VALOR_DESTAQUE_MES = "R$ 50,00";

/** Quantos dias antes do fim do anúncio o e-mail sai. */
export const DIAS_AVISO_RENOVACAO = 5;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type Linha = {
  id: string;
  email: string;
  nome_fantasia: string;
  categoria: string;
  fim: string;
  dias: number;
};

/**
 * Roda uma vez por dia (cron em app/api/cron/permutas). Avisa por e-mail a
 * empresa cujo Destaque da semana termina nos próximos 5 dias, uma única vez
 * por anúncio (aviso_renovacao_em). Não avisa quem já tem outro destaque
 * ativo começando depois (já renovou). Nunca lança erro.
 */
export async function avisarDestaquesAcabando(): Promise<number> {
  try {
    const linhas = await query<Linha>(
      `SELECT b.id, u.email, e.nome_fantasia, c.nome AS categoria,
              to_char(b.fim_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY') AS fim,
              GREATEST(0, ((b.fim_em AT TIME ZONE 'America/Sao_Paulo')::date - (now() AT TIME ZONE 'America/Sao_Paulo')::date))::int AS dias
         FROM banners_categoria b
         JOIN empresas e ON e.usuario_id = b.empresa_id
         JOIN usuarios u ON u.id = b.empresa_id
         JOIN categorias c ON c.id = b.categoria_id
        WHERE b.ativo
          AND b.aviso_renovacao_em IS NULL
          AND b.fim_em > now()
          AND b.fim_em <= now() + make_interval(days => $1)
          AND u.email IS NOT NULL
          AND NOT EXISTS (
                SELECT 1 FROM banners_categoria b2
                 WHERE b2.empresa_id = b.empresa_id AND b2.ativo AND b2.id <> b.id AND b2.fim_em > b.fim_em
              )`,
      [DIAS_AVISO_RENOVACAO]
    );
    if (linhas.length === 0) return 0;

    const config = await getConfiguracoesSite();
    const whatsSuporte = (config[CONFIG_CONTATO_WHATSAPP] ?? "").replace(/\D/g, "");

    let enviados = 0;
    for (const l of linhas) {
      const textoWhats = `Olá! Sou ${l.nome_fantasia} e quero renovar meu Destaque da semana (${l.categoria}) por mais um mês.`;
      const ctaUrl = whatsSuporte
        ? `https://wa.me/55${whatsSuporte.replace(/^55/, "")}?text=${encodeURIComponent(textoWhats)}`
        : buildRenovarDestaqueMailto(l.nome_fantasia, l.categoria);
      const quando = l.dias <= 0 ? "hoje" : l.dias === 1 ? "amanhã" : `em ${l.dias} dias`;

      const item = (t: string) =>
        `<tr><td style="padding:4px 10px 4px 0;vertical-align:top;color:#2f7a4d;font-weight:bold;">✓</td><td style="padding:4px 0;">${t}</td></tr>`;
      const bodyHtml =
        `<p style="margin:0 0 14px;">Olá, <b>${esc(l.nome_fantasia)}</b>! Seu anúncio no <b>Destaque da semana</b> ` +
        `(${esc(l.categoria)}) termina ${quando}, em <b>${l.fim}</b>.</p>` +
        `<p style="margin:0 0 10px;">Para continuar aparecendo para quem está organizando uma festa:</p>` +
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;">` +
        item("Destaque na <b>página inicial</b> do site") +
        item("Destaque na <b>área do cliente</b>, logo depois que ele entra na conta") +
        item("<b>WhatsApp ativo</b> no anúncio: o cliente fala direto com você") +
        `</table>` +
        `<div style="margin:0 0 6px;padding:14px 16px;border-radius:12px;background:#ffe9e1;text-align:center;">` +
        `<div style="font-size:13px;color:#c8401f;">Para ficar no Destaque da semana</div>` +
        `<div style="font-size:24px;font-weight:bold;color:#c8401f;">${VALOR_DESTAQUE_MES} por mês</div>` +
        `</div>`;

      const html = emailShell({
        preheader: `Seu Destaque da semana termina em ${l.fim}. Renove por ${VALOR_DESTAQUE_MES} por mês.`,
        heading: "Seu Destaque da semana está acabando",
        bodyHtml,
        ctaLabel: "Quero renovar",
        ctaUrl,
        footerNote: `Você recebe este e-mail porque anuncia no Destaque da semana da GetFesta. Acompanhe seus anúncios em ${getAppUrl()}/painel/anuncios.`,
      });

      try {
        await sendEmail({ to: l.email, subject: `Seu Destaque da semana termina em ${l.fim}`, html });
        await query(`UPDATE banners_categoria SET aviso_renovacao_em = now() WHERE id = $1`, [l.id]);
        enviados++;
      } catch (err) {
        console.error("Falha no aviso de renovação do destaque", l.id, err);
      }
    }
    return enviados;
  } catch (err) {
    console.error("Falha ao avisar destaques acabando:", err);
    return 0;
  }
}
