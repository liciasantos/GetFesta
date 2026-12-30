import { horaTermino } from "@/lib/vaga-horario";
import type { MinhaVaga } from "@/lib/data/vagas";

/** Campos que o formulário de vaga preenche sozinho ao repetir uma vaga ou usar um modelo.
 * A data nunca vem junto: é a única coisa que a empresa troca. Sem acesso a banco (roda no navegador). */
export type VagaInicial = {
  titulo: string | null;
  categoria_profissional_id: number | null;
  cidade_id: number | null;
  bairro_id: number | null;
  vagas_desejadas: number;
  sexo_desejado: string;
  hora_inicio: string; // HH:MM
  hora_termino: string; // HH:MM
  valor: number | null;
  descricao: string;
  endereco: string | null;
  endereco_instrucoes: string | null;
};

/** Foto dos campos de uma vaga existente (para repetir, editar ou salvar como modelo). */
export function inicialDaVaga(v: MinhaVaga): VagaInicial {
  return {
    titulo: v.titulo,
    categoria_profissional_id: v.categoria_profissional_id,
    cidade_id: v.cidade_id,
    bairro_id: v.bairro_id,
    vagas_desejadas: v.vagas_desejadas,
    sexo_desejado: v.sexo_desejado,
    hora_inicio: v.hora_inicio.slice(0, 5),
    hora_termino: horaTermino(v.hora_inicio, Number(v.duracao_horas))?.hora ?? "",
    valor: v.valor ? Number(v.valor) : null,
    descricao: v.descricao,
    endereco: v.endereco ?? null,
    endereco_instrucoes: v.endereco_instrucoes ?? null,
  };
}

/** Textos prontos para a descrição da vaga, por tipo de evento. A empresa edita à vontade. */
export const SUGESTOES_DESCRICAO: { rotulo: string; texto: (funcao: string) => string }[] = [
  {
    rotulo: "Festa infantil",
    texto: (f) =>
      `Festa infantil. Precisamos de ${f || "profissional"} com simpatia e jeito com crianças. Chegada 30 minutos antes do início para alinhar com a equipe. Tema da festa: [informe]. Idade das crianças: [informe]. Número de convidados: [informe].`,
  },
  {
    rotulo: "Casamento",
    texto: (f) =>
      `Casamento. Precisamos de ${f || "profissional"} com experiência em eventos sociais, boa apresentação e discrição. Chegada 1 hora antes para alinhar com a equipe e o cerimonial. Traje: [informe]. Número de convidados: [informe].`,
  },
  {
    rotulo: "Evento corporativo",
    texto: (f) =>
      `Evento corporativo. Precisamos de ${f || "profissional"} pontual e com postura profissional. Chegada 1 hora antes para montagem e alinhamento. Traje: [informe]. Número de participantes: [informe].`,
  },
];
