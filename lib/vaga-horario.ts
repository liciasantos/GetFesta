/** Horário de início e de término de uma vaga. O banco guarda início + duração (em horas);
 * na tela mostramos "18:00 às 22:00" (início e término) pra ninguém confundir a duração
 * com o horário. Função pura: pode ser usada no servidor e no navegador. */

function minutosDe(hora: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function formatar(totalMin: number): string {
  const t = ((totalMin % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Horário de término a partir do início e da duração. */
export function horaTermino(horaInicio: string, duracaoHoras: number): { hora: string; diaSeguinte: boolean } | null {
  const ini = minutosDe(horaInicio);
  if (ini === null || !Number.isFinite(duracaoHoras)) return null;
  const total = ini + Math.round(duracaoHoras * 60);
  return { hora: formatar(total), diaSeguinte: total >= 1440 };
}

/** Texto pra mostrar na vaga: "18:00 às 22:00" (ou "…às 02:00 (dia seguinte)"). Vagas de 24h ou
 * mais, que não cabem em início/término, mostram "18:00 · 30h". */
export function periodoVaga(horaInicio: string, duracaoHoras: number): string {
  const inicio = horaInicio.slice(0, 5);
  if (!(duracaoHoras > 0) || duracaoHoras >= 24) return duracaoHoras > 0 ? `${inicio} · ${duracaoHoras}h` : inicio;
  const fim = horaTermino(inicio, duracaoHoras);
  if (!fim) return inicio;
  return `${inicio} às ${fim.hora}${fim.diaSeguinte ? " (dia seguinte)" : ""}`;
}

/** Duração em horas entre o início e o término (término antes do início = passou da meia-noite).
 * Retorna null se faltar algum horário ou se forem iguais. */
export function duracaoEntre(horaInicio: string, horaFim: string): number | null {
  const ini = minutosDe(horaInicio);
  const fim = minutosDe(horaFim);
  if (ini === null || fim === null || ini === fim) return null;
  const min = (fim - ini + 1440) % 1440;
  return Math.round((min / 60) * 100) / 100;
}
