/** Motivos rápidos da avaliação que a empresa dá ao profissional (1 toque, como nos apps de corrida).
 * Os slugs ficam gravados em avaliacoes_profissional.motivos - não renomear sem migrar. */

export type Motivo = { slug: string; rotulo: string; emoji: string };

/** Notas 4 e 5: "O que foi bom?" */
export const MOTIVOS_POSITIVOS: Motivo[] = [
  { slug: "pontualidade", rotulo: "Pontualidade", emoji: "⏰" },
  { slug: "simpatia", rotulo: "Simpatia", emoji: "😊" },
  { slug: "profissionalismo", rotulo: "Profissionalismo", emoji: "🤝" },
  { slug: "proatividade", rotulo: "Proatividade", emoji: "💪" },
  { slug: "apresentacao", rotulo: "Boa apresentação", emoji: "✨" },
  { slug: "criancas", rotulo: "Ótimo com as crianças", emoji: "🎈" },
  { slug: "recomendo", rotulo: "Recomendo", emoji: "👍" },
];

/** Notas 1 a 3: "O que podemos melhorar?" */
export const MOTIVOS_NEGATIVOS: Motivo[] = [
  { slug: "atraso", rotulo: "Atraso", emoji: "⏳" },
  { slug: "faltou", rotulo: "Faltou ou cancelou em cima da hora", emoji: "🚫" },
  { slug: "comportamento", rotulo: "Comportamento", emoji: "⚠️" },
  { slug: "apresentacao_ruim", rotulo: "Apresentação", emoji: "👔" },
  { slug: "comunicacao", rotulo: "Comunicação", emoji: "💬" },
  { slug: "orientacoes", rotulo: "Não seguiu as orientações", emoji: "📋" },
  { slug: "desempenho", rotulo: "Desempenho abaixo do esperado", emoji: "📉" },
];

export const TODOS_MOTIVOS: Motivo[] = [...MOTIVOS_POSITIVOS, ...MOTIVOS_NEGATIVOS];

export const motivoPorSlug = (slug: string): Motivo | undefined => TODOS_MOTIVOS.find((m) => m.slug === slug);

export const motivosDaNota = (nota: number): Motivo[] => (nota >= 4 ? MOTIVOS_POSITIVOS : MOTIVOS_NEGATIVOS);

export const tituloMotivos = (nota: number) => (nota >= 4 ? "O que foi bom?" : "O que podemos melhorar?");

/** Só slugs válidos e que combinam com a nota, sem repetir, no máximo 4. */
export function motivosValidos(nota: number, slugs: string[]): string[] {
  const permitidos = new Set(motivosDaNota(nota).map((m) => m.slug));
  return [...new Set(slugs)].filter((s) => permitidos.has(s)).slice(0, 4);
}

/** Ponto de atenção para as empresas: só a partir de 2 citações, para um caso isolado não pesar
 * sozinho contra o profissional. Exceção: falta (ou aviso tarde demais) aparece já na primeira,
 * porque a empresa precisa saber antes de contratar. */
export const MINIMO_CITACOES_ATENCAO = 2;
const MOTIVOS_SEMPRE_VISIVEIS = ["faltou"];

export const atencaoVisivel = (slug: string, quantidade: number): boolean =>
  MOTIVOS_NEGATIVOS.some((m) => m.slug === slug) && (quantidade >= MINIMO_CITACOES_ATENCAO || MOTIVOS_SEMPRE_VISIVEIS.includes(slug));
