import Link from "next/link";
import { Icon } from "@/components/Icon";

/** "Avaliar" / "Avaliada" ao lado de uma vaga concluída. Fora do prazo, nada. */
export default function SituacaoAvaliacao({
  vagaId,
  situacao,
}: {
  vagaId: string;
  situacao: "avaliada" | "pode_avaliar" | "fora_do_prazo" | undefined;
}) {
  if (situacao === "avaliada") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-ok">
        <Icon name="check" className="h-3.5 w-3.5" />
        Avaliada
      </span>
    );
  }
  if (situacao === "pode_avaliar") {
    return (
      <Link
        href={`/perfil-profissional/avaliar/${vagaId}`}
        className="inline-flex min-h-9 shrink-0 items-center rounded-lg bg-accent-soft px-3 text-[12.5px] font-bold text-accent-dark hover:bg-accent-soft-2"
      >
        Avaliar empresa
      </Link>
    );
  }
  return null;
}
