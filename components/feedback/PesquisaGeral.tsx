import { getSession } from "@/lib/auth";
import { jaRespondeuFeedback } from "@/lib/data/feedback";
import { PESQUISA_GERAL, pesquisaGeralNoAr } from "@/lib/feedback";
import PesquisaGeralPopup from "@/components/feedback/PesquisaGeralPopup";

/** Pesquisa geral obrigatória (pop-up) para quem está logado, só no período
 * de PESQUISA_GERAL. Continua montada depois da resposta (com `jaRespondeu`)
 * para o agradecimento não sumir quando a página se atualiza. */
export default async function PesquisaGeral() {
  if (!pesquisaGeralNoAr()) return null;
  const session = await getSession();
  if (!session || session.tipo === "admin") return null;
  const jaRespondeu = await jaRespondeuFeedback(session.usuarioId, PESQUISA_GERAL.contexto);
  return <PesquisaGeralPopup jaRespondeu={jaRespondeu} />;
}
