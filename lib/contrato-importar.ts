/** Importação de contrato (Word/PDF): transforma o texto extraído do arquivo em
 * cláusulas editáveis. Sem acesso a banco nem a arquivos - só texto. A empresa
 * sempre revisa o resultado no editor antes de usar. */

export type ClausulaImportada = { id: string; titulo: string; texto: string };

export const LIMITE_CLAUSULAS = 40;
export const LIMITE_TITULO = 120;
export const LIMITE_TEXTO_CLAUSULA = 5500; // o editor aceita 6000
export const LIMITE_TEXTO_TOTAL = 150_000; // caracteres lidos do arquivo
export const MINIMO_TEXTO = 200; // abaixo disso, provavelmente é PDF escaneado (imagem)

const FIM_DE_FRASE = /[.:;!?)”"]$/;

/** Limpa o texto: quebras, números de página e linhas partidas no meio da frase (comum em PDF). */
export function limparTexto(bruto: string): string {
  const linhas = bruto
    .replace(/\r\n?/g, "\n")
    .replace(/[\u00a0\u2007\u202f]/g, " ")
    .replace(/\f/g, "\n")
    .replace(/-\n(?=[a-zà-ú])/g, "") // hífen de quebra de linha
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim());

  const sem: string[] = [];
  for (const l of linhas) {
    if (/^(p[áa]gina|p[áa]g\.?)\s*\d+(\s*(de|\/)\s*\d+)?$/i.test(l)) continue;
    if (/^\d{1,3}\s*(\/|de)\s*\d{1,3}$/i.test(l)) continue;
    if (/^-?\s*\d{1,3}\s*-?$/.test(l)) continue; // número de página sozinho
    sem.push(l);
  }

  // junta linha cortada: não termina frase e a seguinte começa em minúscula
  const juntas: string[] = [];
  for (const l of sem) {
    const ant = juntas[juntas.length - 1];
    if (ant && l && /^[a-zà-ú(]/.test(l) && !FIM_DE_FRASE.test(ant) && ant.length > 0) juntas[juntas.length - 1] = `${ant} ${l}`;
    else juntas.push(l);
  }
  return juntas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function maioriaMaiuscula(s: string): boolean {
  const letras = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letras.length < 4) return false;
  const maiusculas = letras.replace(/[^A-ZÀ-ÞÇ]/g, "").length;
  return maiusculas / letras.length >= 0.8;
}

/** "CLÁUSULA PRIMEIRA - DO OBJETO" -> "Cláusula primeira - Do objeto". */
function frase(s: string): string {
  const t = s.trim();
  if (!maioriaMaiuscula(t)) return t;
  const m = t.toLowerCase();
  // maiúscula no começo e depois de "N. " ou " - "
  return m.replace(/^(\d{1,2}[.)]\s+)?(\S)/, (_, n, c) => `${n ?? ""}${c.toUpperCase()}`).replace(/(\s[-–—]\s+)(\S)/, (_, s, c) => `${s}${c.toUpperCase()}`);
}

/** O editor já numera as cláusulas: tira "Cláusula primeira -" e "3." do começo do título (se sobrar algo). */
function semNumeracao(titulo: string): string {
  const limpo = titulo
    .replace(/^cl[áa]usula\s+\S+(?:\s+\S+){0,2}?\s*[-–—:.]\s+/i, "")
    .replace(/^\d{1,2}\s*[.)-]\s+/, "")
    .trim();
  return limpo.length >= 3 ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : titulo;
}

type Cabecalho = { linha: number; titulo: string; resto: string };

const RE_CLAUSULA = /^(cl[áa]usula\s+(?:[a-zà-ú0-9ªº°.]+)(?:\s+[a-zà-ú0-9ªº°.]+){0,2}?)\s*(?:[-–—:.]\s*(.*))?$/i;
const RE_NUMERADO = /^(\d{1,2})\s*[.)-]\s+(\S.{2,90})$/;

function acharCabecalhos(linhas: string[]): Cabecalho[] {
  const a: Cabecalho[] = [];
  const b: Cabecalho[] = [];
  const c: Cabecalho[] = [];
  linhas.forEach((l, i) => {
    if (!l) return;
    const ca = RE_CLAUSULA.exec(l);
    if (ca && /^cl[áa]usula\s+(primeira|segunda|terceira|quarta|quinta|sexta|s[ée]tima|oitava|nona|d[ée]cima|vig[ée]sima|trig[ée]sima|\d|[ivxl]+\b)/i.test(l)) {
      const resto = (ca[2] ?? "").trim();
      if (resto.length <= 100) a.push({ linha: i, titulo: resto ? `${ca[1].trim()} - ${resto}` : ca[1].trim(), resto: "" });
      else a.push({ linha: i, titulo: ca[1].trim(), resto });
      return;
    }
    const nb = RE_NUMERADO.exec(l);
    if (nb && l.length <= 95 && !/[.;,]$/.test(l) && (maioriaMaiuscula(nb[2]) || l.length <= 60)) {
      b.push({ linha: i, titulo: `${nb[1]}. ${nb[2]}`, resto: "" });
      return;
    }
    if (l.length >= 4 && l.length <= 90 && maioriaMaiuscula(l) && !/[.;,:]$/.test(l)) c.push({ linha: i, titulo: l, resto: "" });
  });
  if (a.length >= 2) return a;
  if (b.length >= 3) return b;
  if (c.length >= 2) return c;
  return [];
}

function partir(texto: string): string[] {
  if (texto.length <= LIMITE_TEXTO_CLAUSULA) return [texto];
  const partes: string[] = [];
  let atual = "";
  for (const par of texto.split("\n")) {
    if (atual && atual.length + par.length + 1 > LIMITE_TEXTO_CLAUSULA) {
      partes.push(atual);
      atual = "";
    }
    // parágrafo gigante sem quebra: corta no limite
    let resto = par;
    while (resto.length > LIMITE_TEXTO_CLAUSULA) {
      partes.push(resto.slice(0, LIMITE_TEXTO_CLAUSULA));
      resto = resto.slice(LIMITE_TEXTO_CLAUSULA);
    }
    atual = atual ? `${atual}\n${resto}` : resto;
  }
  if (atual) partes.push(atual);
  return partes;
}

export function novoId(i: number): string {
  return `imp${Date.now().toString(36)}${i.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Separa o texto do contrato em cláusulas (título + texto), respeitando os limites do editor. */
export function separarEmClausulas(brutoOuLimpo: string): { clausulas: ClausulaImportada[]; reconhecidas: boolean } | { erro: string } {
  const texto = limparTexto(brutoOuLimpo).slice(0, LIMITE_TEXTO_TOTAL);
  if (texto.replace(/\s/g, "").length < MINIMO_TEXTO)
    return { erro: "Não encontramos texto suficiente no arquivo. Se for um PDF escaneado (foto), envie a versão em Word ou um PDF com texto selecionável." };

  const linhas = texto.split("\n");
  const cabecalhos = acharCabecalhos(linhas);
  const blocos: Array<{ titulo: string; texto: string }> = [];

  if (cabecalhos.length === 0) {
    blocos.push({ titulo: "Texto do contrato", texto });
  } else {
    const antes = linhas.slice(0, cabecalhos[0].linha).join("\n").trim();
    if (antes.replace(/\s/g, "").length > 40) blocos.push({ titulo: "Partes e introdução", texto: antes });
    cabecalhos.forEach((c, k) => {
      const fim = k + 1 < cabecalhos.length ? cabecalhos[k + 1].linha : linhas.length;
      const corpo = [c.resto, ...linhas.slice(c.linha + 1, fim)].filter((l, idx) => l !== "" || idx > 0).join("\n").replace(/\n{2,}/g, "\n").trim();
      blocos.push({ titulo: semNumeracao(frase(c.titulo)), texto: corpo });
    });
  }

  const clausulas: ClausulaImportada[] = [];
  for (const b of blocos) {
    const partes = partir(b.texto || "(sem texto)");
    partes.forEach((p, k) => {
      const base = b.titulo.slice(0, LIMITE_TITULO);
      const titulo = partes.length > 1 ? `${base.slice(0, LIMITE_TITULO - 12)} (parte ${k + 1})` : base;
      clausulas.push({ id: novoId(clausulas.length), titulo, texto: p });
    });
  }
  if (clausulas.length > LIMITE_CLAUSULAS) return { erro: `O contrato ficou com ${clausulas.length} cláusulas e o editor aceita até ${LIMITE_CLAUSULAS}. Envie uma versão mais enxuta ou divida em dois contratos.` };
  return { clausulas, reconhecidas: cabecalhos.length > 0 };
}
