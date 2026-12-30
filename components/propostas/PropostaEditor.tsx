"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { criarContratoDaProposta, gerarLinkProposta, mudarStatusProposta, salvarProposta } from "@/lib/actions/propostas";
import type { LinkProposta } from "@/lib/data/propostas";
import BotaoEnviar from "@/components/BotaoEnviar";
import Link from "next/link";
import { moeda, montarTexto, novoIdClausula, type CategoriaContrato, type DadosEmpresaContrato } from "@/lib/contratos";
import {
  CAMPOS_PROPOSTA,
  STATUS_PROPOSTA,
  calcularTotais,
  valoresDaProposta,
  type DadosProposta,
  type ItemProposta,
  type Secao,
  type StatusProposta,
} from "@/lib/propostas";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { toast } from "@/lib/toast";
import PropostaDocumento from "@/components/propostas/PropostaDocumento";

const INPUT = "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[16px] sm:text-sm";
const LABEL = "text-[11px] font-bold uppercase text-muted-2";

function Campo({ rotulo, children, className = "" }: { rotulo: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className={LABEL}>{rotulo}</span>
      {children}
    </label>
  );
}

export default function PropostaEditor({
  id,
  categoria,
  tituloInicial,
  statusInicial,
  dadosIniciais,
  itensIniciais,
  secoesIniciais,
  empresa,
  hojeIso,
  link,
  catalogo,
  catalogoLiberado,
}: {
  id: string;
  categoria: CategoriaContrato;
  tituloInicial: string;
  statusInicial: StatusProposta;
  dadosIniciais: DadosProposta;
  itensIniciais: ItemProposta[];
  secoesIniciais: Secao[];
  empresa: DadosEmpresaContrato;
  hojeIso: string;
  link: LinkProposta;
  catalogo: { id: string; nome: string; preco: number | null }[];
  catalogoLiberado: boolean;
}) {
  const [titulo, setTitulo] = useState(tituloInicial);
  const [dados, setDados] = useState(dadosIniciais);
  const [itens, setItens] = useState(itensIniciais);
  const [secoes, setSecoes] = useState(secoesIniciais);
  const [status, setStatus] = useState(statusInicial);
  const [aberta, setAberta] = useState<string | null>(null);
  const [sujo, setSujo] = useState(false);
  const [pendente, iniciar] = useTransition();
  const areas = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const cursores = useRef<Record<string, number>>({});
  const hoje = useMemo(() => new Date(hojeIso), [hojeIso]);
  const totais = useMemo(() => calcularTotais(itens, dados.desconto), [itens, dados.desconto]);

  const mudarDados = (campo: keyof DadosProposta, valor: string) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setSujo(true);
  };
  const mudarItem = (iid: string, parte: Partial<ItemProposta>) => {
    setItens((is) => is.map((i) => (i.id === iid ? { ...i, ...parte } : i)));
    setSujo(true);
  };
  const adicionarItem = () => {
    setItens((is) => [...is, { id: novoIdClausula(), descricao: "", quantidade: "1", valorUnit: "" }]);
    setSujo(true);
  };
  const adicionarDoCatalogo = (cid: string) => {
    const c = catalogo.find((x) => x.id === cid);
    if (!c) return;
    setItens((is) => [...is, { id: novoIdClausula(), descricao: c.nome, quantidade: "1", valorUnit: c.preco === null ? "" : c.preco.toFixed(2).replace(".", ",") }]);
    setSujo(true);
  };
  const removerItem = (iid: string) => {
    setItens((is) => is.filter((i) => i.id !== iid));
    setSujo(true);
  };

  const mudarSecao = (sid: string, parte: Partial<Secao>) => {
    setSecoes((ss) => ss.map((c) => (c.id === sid ? { ...c, ...parte } : c)));
    setSujo(true);
  };
  const moverSecao = (i: number, d: -1 | 1) => {
    setSecoes((ss) => {
      const j = i + d;
      if (j < 0 || j >= ss.length) return ss;
      const n = [...ss];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
    setSujo(true);
  };
  const removerSecao = (sid: string) => {
    if (!window.confirm("Remover esse bloco de texto da proposta?")) return;
    setSecoes((ss) => ss.filter((c) => c.id !== sid));
    setSujo(true);
  };
  const adicionarSecao = () => {
    const nova: Secao = { id: novoIdClausula(), titulo: "Novo bloco", texto: "" };
    setSecoes((ss) => [...ss, nova]);
    setAberta(nova.id);
    setSujo(true);
  };
  const inserirCampo = (sid: string, chave: string) => {
    if (!chave) return;
    const ta = areas.current[sid];
    const marca = `{{${chave}}}`;
    const atual = secoes.find((c) => c.id === sid)?.texto ?? "";
    const pos = Math.min(cursores.current[sid] ?? atual.length, atual.length);
    mudarSecao(sid, { texto: atual.slice(0, pos) + marca + atual.slice(pos) });
    requestAnimationFrame(() => {
      if (ta) {
        ta.focus();
        ta.setSelectionRange(pos + marca.length, pos + marca.length);
      }
    });
  };

  async function gravar(): Promise<boolean> {
    const r = await salvarProposta(id, { titulo, dados, itens, secoes });
    if (r?.error) {
      toast(r.error, "erro");
      return false;
    }
    setSujo(false);
    return true;
  }

  const salvar = () =>
    iniciar(async () => {
      if (await gravar()) toast("Proposta salva");
    });

  const baixarPdf = () =>
    iniciar(async () => {
      if (!(await gravar())) return;
      const a = document.createElement("a");
      a.href = `/api/propostas/${id}/pdf`;
      a.download = "";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("Gerando o PDF da proposta...");
    });

  const enviarWhatsapp = () =>
    iniciar(async () => {
      if (!(await gravar())) return;
      const tel = dados.clienteWhatsapp.replace(/\D/g, "");
      if (tel.length < 10) {
        toast("Preencha o WhatsApp do cliente para enviar", "erro");
        return;
      }
      const valores = valoresDaProposta(dados, itens, empresa);
      const primeiro = dados.clienteNome.split(" ")[0];
      const msg = `Olá${primeiro ? `, ${primeiro}` : ""}! Segue a proposta para o seu evento${valores.data_evento ? ` do dia ${valores.data_evento}` : ""}${
        valores.valor_total ? ` (total ${valores.valor_total})` : ""
      }.${valores.validade ? ` Ela é válida até ${valores.validade}.` : ""} Qualquer dúvida é só me chamar! ${empresa.nomeFantasia}`;
      const marcarEnviada = async () => {
        if (status === "rascunho") {
          const r = await mudarStatusProposta(id, "enviada");
          if (!r?.error) setStatus("enviada");
        }
      };

      // 1) celular/app instalado: abre a folha de compartilhamento já com o PDF anexado
      try {
        const resp = await fetch(`/api/propostas/${id}/pdf`);
        if (resp.ok) {
          const arquivo = new File([await resp.blob()], "proposta.pdf", { type: "application/pdf" });
          if (navigator.canShare?.({ files: [arquivo] })) {
            await navigator.share({ files: [arquivo], text: msg });
            await marcarEnviada();
            return;
          }
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }

      // 2) sem compartilhamento de arquivo: abre o WhatsApp do cliente com a mensagem
      await marcarEnviada();
      window.location.assign(`https://wa.me/${tel.startsWith("55") ? tel : `55${tel}`}?text=${encodeURIComponent(msg + " Vou enviar o PDF em seguida.")}`);
    });

  const copiarTexto = async () => {
    const valores = valoresDaProposta(dados, itens, empresa);
    const linhas = itens
      .filter((i) => i.descricao.trim())
      .map((i, k) => `${k + 1}. ${i.descricao}${i.valorUnit.trim() ? ` - ${i.quantidade.trim() || "1"} x ${i.valorUnit}` : ""}`)
      .join("\n");
    const blocos = secoes.map((c) => `${c.titulo}\n${montarTexto(c.texto, valores).map((p) => p.texto).join("")}`).join("\n\n");
    const corpo = `${titulo}\n\n${linhas}\nTotal: ${moeda(totais.total)}\n\n${blocos}`;
    try {
      await navigator.clipboard.writeText(corpo);
      toast("Texto da proposta copiado");
    } catch {
      toast("Não foi possível copiar", "erro");
    }
  };

  const aceita = !!link.aceitaEm;

  /** Gera o link (ou reaproveita) depois de salvar, e marca como enviada. */
  const obterLink = async (): Promise<string | null> => {
    if (!(await gravar())) return null;
    const r = await gerarLinkProposta(id);
    if (r.error || !r.url) {
      toast(r.error ?? "Não foi possível gerar o link", "erro");
      return null;
    }
    setStatus("enviada");
    return r.url;
  };

  const copiarLink = () =>
    iniciar(async () => {
      const url = await obterLink();
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copiado! Cole na conversa com o cliente.");
      } catch {
        toast(url);
      }
    });

  const enviarLinkWhatsapp = () =>
    iniciar(async () => {
      const tel = dados.clienteWhatsapp.replace(/\D/g, "");
      if (tel.length < 10) {
        toast("Preencha o WhatsApp do cliente para enviar o link", "erro");
        return;
      }
      const url = await obterLink();
      if (!url) return;
      const primeiro = dados.clienteNome.split(" ")[0];
      const msg = `Olá${primeiro ? `, ${primeiro}` : ""}! Preparei a proposta para o seu evento. Dá para ver tudo e aceitar por aqui: ${url} - ${empresa.nomeFantasia}`;
      window.location.assign(`https://wa.me/${tel.startsWith("55") ? tel : `55${tel}`}?text=${encodeURIComponent(msg)}`);
    });

  const trocarStatus = (novo: StatusProposta) =>
    iniciar(async () => {
      const r = await mudarStatusProposta(id, novo);
      if (r?.error) toast(r.error, "erro");
      else {
        setStatus(novo);
        toast(`Marcada como ${STATUS_PROPOSTA[novo].toLowerCase()}`);
      }
    });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={salvar} disabled={pendente} className={buttonClass("primary", "sm")}>
          {pendente ? "Salvando..." : sujo ? "Salvar alterações" : "Salvar"}
        </button>
        <button type="button" onClick={baixarPdf} disabled={pendente} className={buttonClass("secondary", "sm")}>
          <Icon name="download" className="h-4 w-4" /> Baixar PDF
        </button>
        <button type="button" onClick={enviarWhatsapp} disabled={pendente} className={buttonClass("whatsapp", "sm")}>
          <Icon name="chat" className="h-4 w-4" /> Enviar PDF pelo WhatsApp
        </button>
        <button type="button" onClick={copiarTexto} className={buttonClass("ghost", "sm")}>
          <Icon name="copy" className="h-4 w-4" /> Copiar texto
        </button>
        <Link
          href={`/painel/vagas/nova?proposta=${id}`}
          title="Já preenche data, horário, endereço e descrição da festa para você achar o profissional"
          className={buttonClass("secondary", "sm")}
        >
          <Icon name="userPlus" className="h-4 w-4" /> Criar vaga para este evento
        </Link>
        {!aceita && (
          <>
            <button type="button" onClick={enviarLinkWhatsapp} disabled={pendente} className={buttonClass("whatsapp", "sm")}>
              <Icon name="chat" className="h-4 w-4" /> Enviar link para aceitar
            </button>
            <button type="button" onClick={copiarLink} disabled={pendente} className={buttonClass("ghost", "sm")}>
              <Icon name="copy" className="h-4 w-4" /> Copiar link
            </button>
          </>
        )}
        <span className="ml-auto flex items-center gap-2 text-[12.5px] text-muted">
          <label htmlFor="proposta-status" className="font-bold">
            Status
          </label>
          <select
            id="proposta-status"
            value={status}
            onChange={(e) => trocarStatus(e.target.value as StatusProposta)}
            className="rounded-md border border-border bg-surface px-2 py-1.5 text-[13px] font-semibold text-text"
          >
            {Object.entries(STATUS_PROPOSTA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </span>
      </div>
      {aceita && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-ok bg-ok-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-semibold text-ok">
            🎉 Aceita por {link.aceiteNome} em {link.aceitaEm}. A proposta não pode mais ser alterada.
          </p>
          {link.contratoId ? (
            <Link href={`/painel/contratos/${link.contratoId}`} className={buttonClass("primary", "sm")}>
              Abrir o contrato
            </Link>
          ) : (
            <form action={criarContratoDaProposta}>
              <input type="hidden" name="id" value={id} />
              <BotaoEnviar carregando="Criando contrato..." className={buttonClass("primary", "sm")}>
                Criar contrato a partir desta proposta
              </BotaoEnviar>
            </form>
          )}
        </div>
      )}
      {!aceita && link.recusadaEm && (
        <p className="mb-4 rounded-xl border border-border bg-surface-alt p-3 text-[13.5px] text-muted">
          O cliente recusou em {link.recusadaEm}.{link.recusaMotivo ? ` Motivo: ${link.recusaMotivo}` : ""} Se ajustar a proposta e enviar o link de novo, ela volta a valer.
        </p>
      )}
      {!aceita && !link.recusadaEm && link.token && (
        <p className="mb-4 text-[13px] text-muted">
          {link.visualizadaEm ? `👀 O cliente abriu a proposta em ${link.visualizadaEm}. Ainda não aceitou.` : "Link enviado. O cliente ainda não abriu a proposta."}
        </p>
      )}
      {sujo && <p className="mb-3 text-[12.5px] font-semibold text-note-text">Você tem alterações não salvas.</p>}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="flex w-full min-w-0 flex-col gap-4 xl:max-w-[520px]">
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <Campo rotulo="Nome da proposta (só você vê)">
              <input
                value={titulo}
                onChange={(e) => {
                  setTitulo(e.target.value);
                  setSujo(true);
                }}
                maxLength={180}
                className={INPUT}
              />
            </Campo>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-[15px] font-extrabold">Cliente</h2>
            <Campo rotulo="Nome do cliente">
              <input value={dados.clienteNome} onChange={(e) => mudarDados("clienteNome", e.target.value)} maxLength={180} className={INPUT} autoComplete="off" />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="WhatsApp">
                <input value={dados.clienteWhatsapp} onChange={(e) => mudarDados("clienteWhatsapp", e.target.value)} maxLength={30} inputMode="tel" className={INPUT} placeholder="(21) 99999-0000" autoComplete="off" />
              </Campo>
              <Campo rotulo="E-mail (opcional)">
                <input type="email" value={dados.clienteEmail} onChange={(e) => mudarDados("clienteEmail", e.target.value)} maxLength={160} className={INPUT} autoComplete="off" />
              </Campo>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-[15px] font-extrabold">Evento</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo rotulo="Data">
                <input type="date" value={dados.dataEvento} onChange={(e) => mudarDados("dataEvento", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Início">
                <input type="time" value={dados.horaInicio} onChange={(e) => mudarDados("horaInicio", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Término">
                <input type="time" value={dados.horaFim} onChange={(e) => mudarDados("horaFim", e.target.value)} className={INPUT} />
              </Campo>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Convidados">
                <input value={dados.convidados} onChange={(e) => mudarDados("convidados", e.target.value)} maxLength={10} inputMode="numeric" className={INPUT} />
              </Campo>
              <Campo rotulo="Local do evento">
                <input value={dados.localEvento} onChange={(e) => mudarDados("localEvento", e.target.value)} maxLength={300} className={INPUT} placeholder="Rua, número, cidade" autoComplete="off" />
              </Campo>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold">Itens e valores</h2>
              <button type="button" onClick={adicionarItem} className="text-[13px] font-bold text-accent-dark underline">
                + Adicionar item
              </button>
            </div>
            {catalogoLiberado ? (
              catalogo.length > 0 ? (
                <label className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-alt px-3 py-2 text-[12.5px]">
                  <span className="font-bold">📒 Adicionar do meu catálogo:</span>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) adicionarDoCatalogo(e.target.value);
                    }}
                    className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1.5 text-[13px]"
                  >
                    <option value="">Escolha um serviço...</option>
                    {catalogo.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.preco !== null ? ` · ${moeda(c.preco)}` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="rounded-lg bg-surface-alt px-3 py-2 text-[12.5px] text-muted">
                  📒 Seu catálogo está vazio.{" "}
                  <Link href="/painel/catalogo" className="font-bold text-accent-dark underline">
                    Cadastre seus serviços e preços
                  </Link>{" "}
                  para montar propostas mais rápido.
                </p>
              )
            ) : (
              <p className="rounded-lg bg-surface-alt px-3 py-2 text-[12.5px] text-muted">
                📒 <b className="text-text">Catálogo de serviços</b> (planos Light e Completo): cadastre seus preços uma vez e adicione na proposta com um toque.{" "}
                <Link href="/painel/catalogo" className="font-bold text-accent-dark underline">
                  Saiba mais
                </Link>
              </p>
            )}
            {itens.length === 0 && <p className="text-[12.5px] text-muted">Adicione os serviços e produtos da proposta.</p>}
            {itens.map((i, k) => {
              const sub = totais.linhas.find((l) => l.id === i.id)?.subtotal;
              return (
                <div key={i.id} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                  <div className="flex items-start gap-2">
                    <Campo rotulo={`Item ${k + 1}`} className="min-w-0 flex-1">
                      <input value={i.descricao} onChange={(e) => mudarItem(i.id, { descricao: e.target.value })} maxLength={200} className={INPUT} placeholder="Ex: Buffet completo" />
                    </Campo>
                    <button type="button" onClick={() => removerItem(i.id)} aria-label="Remover item" className="mt-5 h-9 w-9 shrink-0 rounded-md text-danger-dark hover:bg-danger-soft">
                      <Icon name="x" className="mx-auto h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Campo rotulo="Qtd.">
                      <input value={i.quantidade} onChange={(e) => mudarItem(i.id, { quantidade: e.target.value })} maxLength={10} inputMode="decimal" className={INPUT} placeholder="1" />
                    </Campo>
                    <Campo rotulo="Valor unit. (R$)">
                      <input value={i.valorUnit} onChange={(e) => mudarItem(i.id, { valorUnit: e.target.value })} maxLength={20} inputMode="decimal" className={INPUT} placeholder="0,00" />
                    </Campo>
                    <div className="flex flex-col gap-1">
                      <span className={LABEL}>Subtotal</span>
                      <span className="rounded-md bg-surface-alt px-3 py-2.5 text-[16px] font-semibold sm:text-sm">{sub != null ? moeda(sub) : "-"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Desconto (R$, opcional)">
                <input value={dados.desconto} onChange={(e) => mudarDados("desconto", e.target.value)} maxLength={20} inputMode="decimal" className={INPUT} placeholder="0,00" />
              </Campo>
              <div className="flex flex-col gap-1">
                <span className={LABEL}>Total da proposta</span>
                <span className="rounded-md bg-accent-soft px-3 py-2.5 text-[16px] font-extrabold text-accent-dark sm:text-sm">{moeda(totais.total)}</span>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-[15px] font-extrabold">Pagamento e validade</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Sinal para reservar (R$)">
                <input value={dados.sinal} onChange={(e) => mudarDados("sinal", e.target.value)} maxLength={20} inputMode="decimal" className={INPUT} placeholder="1000" />
              </Campo>
              <Campo rotulo="Sinal até">
                <input type="date" value={dados.sinalPrazo} onChange={(e) => mudarDados("sinalPrazo", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Restante até">
                <input type="date" value={dados.restantePrazo} onChange={(e) => mudarDados("restantePrazo", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Proposta válida até">
                <input type="date" value={dados.validade} onChange={(e) => mudarDados("validade", e.target.value)} className={INPUT} />
              </Campo>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold">Textos da proposta</h2>
              <button type="button" onClick={adicionarSecao} className="text-[13px] font-bold text-accent-dark underline">
                + Adicionar bloco
              </button>
            </div>
            <p className="text-[12px] text-muted">Toque num bloco para editar o texto. Os campos entre {"{{ }}"} se preenchem sozinhos.</p>
            {secoes.map((c, i) => {
              const ativa = aberta === c.id;
              return (
                <div key={c.id} className={`rounded-lg border ${ativa ? "border-accent-strong bg-accent-soft/30" : "border-border"}`}>
                  <div className="flex items-center gap-1 px-3 py-2">
                    <button type="button" onClick={() => setAberta(ativa ? null : c.id)} aria-expanded={ativa} className="min-h-9 flex-1 text-left text-[13.5px] font-bold">
                      {i + 1}. {c.titulo || "Sem título"}
                    </button>
                    <button type="button" onClick={() => moverSecao(i, -1)} disabled={i === 0} aria-label="Subir bloco" className="h-9 w-9 rounded-md text-muted hover:bg-surface-alt disabled:opacity-30">↑</button>
                    <button type="button" onClick={() => moverSecao(i, 1)} disabled={i === secoes.length - 1} aria-label="Descer bloco" className="h-9 w-9 rounded-md text-muted hover:bg-surface-alt disabled:opacity-30">↓</button>
                    <button type="button" onClick={() => removerSecao(c.id)} aria-label="Remover bloco" className="h-9 w-9 rounded-md text-danger-dark hover:bg-danger-soft">
                      <Icon name="x" className="mx-auto h-4 w-4" />
                    </button>
                  </div>
                  {ativa && (
                    <div className="flex flex-col gap-2 border-t border-border px-3 pb-3 pt-2">
                      <Campo rotulo="Título do bloco">
                        <input value={c.titulo} onChange={(e) => mudarSecao(c.id, { titulo: e.target.value })} maxLength={120} className={INPUT} />
                      </Campo>
                      <Campo rotulo="Texto">
                        <textarea
                          ref={(el) => {
                            areas.current[c.id] = el;
                          }}
                          value={c.texto}
                          onChange={(e) => mudarSecao(c.id, { texto: e.target.value })}
                          onBlur={(e) => {
                            cursores.current[c.id] = e.target.selectionStart;
                          }}
                          maxLength={4000}
                          rows={6}
                          className={INPUT}
                        />
                      </Campo>
                      <label className="flex items-center gap-2 text-[12.5px] text-muted">
                        <span className="font-bold">Inserir campo automático:</span>
                        <select value="" onChange={(e) => inserirCampo(c.id, e.target.value)} className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1.5 text-[13px] text-text">
                          <option value="">Escolher...</option>
                          {CAMPOS_PROPOSTA.map((f) => (
                            <option key={f.chave} value={f.chave}>
                              {f.rotulo}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </div>

        <div className="min-w-0 flex-1 rounded-xl bg-surface-alt p-3 sm:p-5">
          <PropostaDocumento empresa={empresa} categoria={categoria} dados={dados} itens={itens} secoes={secoes} hoje={hoje} />
          <p className="mt-3 text-center text-[12px] text-muted">Prévia ao vivo. Campos em amarelo ainda não foram preenchidos.</p>
        </div>
      </div>
    </>
  );
}
