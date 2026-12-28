import Link from "next/link";
import type { Metadata } from "next";
import Moeda from "@/components/moedas/Moeda";
import { paginaMetadata } from "@/lib/seo";
import { ARROBA_INSTAGRAM, HASHTAG_PARCERIA, LIMITES, MOEDAS, NIVEIS, NOME_GUILDA, PREMIOS_TRIMESTRE, premioDoMes } from "@/lib/moedas";

export const metadata: Metadata = paginaMetadata({
  title: "Como funcionam as moedas GetFesta | Dúvidas",
  description: "Entre na Guilda GetFesta, cumpra missões, suba de nível e concorra a ingressos, brindes e planos. Veja as regras e perguntas frequentes.",
});

/** Função (e não constante) para o prêmio mudar de mês sem novo deploy. */
const perguntas = (): { p: string; r: string }[] => [
  {
    p: `O que é a ${NOME_GUILDA}?`,
    r: "É o jogo de divulgação do GetFesta. Você entra na guilda ao criar a conta, cumpre missões que ajudam a plataforma a crescer, ganha moedas, sobe de nível e disputa a recompensa da temporada.",
  },
  {
    p: "Como funcionam os níveis?",
    r: `O nível vem das moedas confirmadas desde que você entrou e não zera. São ${NIVEIS.length} níveis: ${NIVEIS.map((n) => `${n.nome} (${n.minimo}+)`).join(", ")}. Quem está no topo da temporada também ganha um título, como Campeão da temporada.`,
  },
  {
    p: "O que são as moedas GetFesta?",
    r: "É o nosso jeito de agradecer quem divulga a plataforma. Cada ação que ajuda o GetFesta a crescer rende moedas, e quem junta mais moedas concorre a prêmios.",
  },
  {
    p: "Quem pode participar?",
    r: "Empresas, profissionais e clientes com conta no GetFesta. Quem já tinha conta na estreia das moedas participa direto; quem se cadastrar depois precisa confirmar o e-mail. Todo mundo participa do mesmo ranking.",
  },
  {
    p: "Como eu ganho moedas?",
    r: `Indicando pessoas pelo seu link (${MOEDAS.indicacaoCadastro} moedas quando ela confirma o e-mail e mais ${MOEDAS.indicacaoAtivacao} quando usa a plataforma de verdade), postando no Instagram marcando ${ARROBA_INSTAGRAM} com ${HASHTAG_PARCERIA} (${MOEDAS.postInstagram} moedas por post aprovado) compartilhando vagas de profissionais (${MOEDAS.compartilharVaga} moeda por vaga diferente, até ${LIMITES.vagasPorDia} por dia, para empresas e profissionais) concluindo vagas (selecionado, evento realizado e feedback da empresa enviado: o profissional ganha ${MOEDAS.selecionadoVaga} por ser escolhido, ${MOEDAS.feedbackRecebido} por receber o feedback e ${MOEDAS.feedbackDado} por enviar o dele; a empresa ganha ${MOEDAS.feedbackDado} por feedback enviado; se a empresa não enviar o feedback, a moeda da seleção sai ${LIMITES.diasSelecaoSemFeedback} dias após o evento) e lendo ou compartilhando artigos do blog (${MOEDAS.lerArtigo} moeda por artigo lido por ${LIMITES.leituraSegundos} segundos com rolagem e ${MOEDAS.compartilharArtigo} por artigo compartilhado, uma vez por artigo).`,
  },
  {
    p: "Qual é o prêmio deste mês?",
    r: `${premioDoMes()?.colocacoes.join("; ") ?? "O prêmio deste mês ainda vai ser anunciado"}. A cada mês o prêmio pode mudar e a gente avisa aqui e na sua área logada.`,
  },
  {
    p: "E os prêmios do trimestre?",
    r: `A cada 3 meses (janeiro a março, abril a junho, julho a setembro, outubro a dezembro), os ${PREMIOS_TRIMESTRE.quantosLight} primeiros do ranking ganham ${PREMIOS_TRIMESTRE.light}. Os ${PREMIOS_TRIMESTRE.quantosBrinde} primeiros também levam o ${PREMIOS_TRIMESTRE.brindes}.`,
  },
  {
    p: "Existe um mínimo para concorrer?",
    r: `Sim. No mês, ${LIMITES.minimoMes} moedas. No trimestre, ${LIMITES.minimoTrimestre} moedas e pelo menos ${LIMITES.minimoMes} em ${LIMITES.mesesAtivosTrimestre} dos 3 meses, para premiar quem divulga sempre, não só num mês.`,
  },
  {
    p: "As moedas entram na hora?",
    r: `Não. Moedas de indicação ficam ${LIMITES.carenciaIndicacaoDias} dias em carência antes de contar no ranking. Posts do Instagram contam depois que a equipe aprova, em até 2 dias úteis. Você vê tudo isso no seu histórico.`,
  },
  {
    p: "Como o post do Instagram é aprovado?",
    r: `O post precisa ser público, marcar ${ARROBA_INSTAGRAM}, usar ${HASHTAG_PARCERIA} (a regra de publicidade pede que fique claro que há uma parceria) e falar do GetFesta. Cole o link na sua página de moedas. Se o post for apagado antes de 30 dias, as moedas podem ser retiradas.`,
  },
  {
    p: "O que não vale?",
    r: "Criar contas falsas, indicar a si mesmo ou a quem está na mesma rede, comprar curtidas ou seguidores, repetir o mesmo post, usar spam ou combinar com outras pessoas para inflar moedas. Contas assim perdem as moedas e podem ser desclassificadas.",
  },
  {
    p: "Existe limite de moedas?",
    r: `Existem tetos por mês para manter a disputa justa: até ${LIMITES.indicadosPorMes} indicações, ${LIMITES.vagasPorMes} vagas compartilhadas (${LIMITES.vagasPorDia} por dia) ${LIMITES.postsPorSemana} posts por semana ${LIMITES.selecoesPorMes} seleções em vagas, ${LIMITES.feedbacksPorMes} feedbacks e ${LIMITES.artigosPorMes} moedas de blog (${LIMITES.artigosPorDia} por dia).`,
  },
  {
    p: "Quem confere antes de entregar o prêmio?",
    r: "A equipe do GetFesta revisa os premiados: idade da conta, origem das indicações e posts. Só então o prêmio é entregue. Cada pessoa ou empresa recebe um prêmio por período e, em caso de empate, vence quem chegou primeiro àquele total.",
  },
  {
    p: "Quem aparece no ranking?",
    r: "Só quem está logado vê o ranking de moedas. Empresas aparecem pelo nome fantasia e pessoas só pelo primeiro nome. Nenhum dado de contato é mostrado.",
  },
  {
    p: "Preciso pagar alguma coisa?",
    r: "Não. Participar é grátis. As moedas não têm valor em dinheiro e não podem ser trocadas ou vendidas.",
  },
];

export default function DuvidasMoedasPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center gap-3">
        <Moeda className="h-12 w-12" />
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight">Guilda GetFesta: como funcionam as moedas</h1>
          <p className="text-[13.5px] text-muted">Cumpra missões, junte moedas, suba de nível e conquiste recompensas.</p>
        </div>
      </div>

      <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-surface">
        {perguntas().map((q) => (
          <details key={q.p} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-bold">
              {q.p}
              <span aria-hidden className="text-accent-dark transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{q.r}</p>
          </details>
        ))}
      </div>

      <p className="mt-6 text-[12.5px] text-muted">
        As regras podem mudar com aviso aqui na página. Dúvidas: contato@getfesta.com.br.
      </p>
      <p className="mt-5">
        <Link href="/moedas" className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-bold text-white">Ver minhas moedas</Link>
      </p>
    </div>
  );
}
