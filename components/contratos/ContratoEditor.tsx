"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { cancelarLinkAssinatura, gerarCodigoManual, gerarLinkAssinatura, mudarStatusContrato, salvarComoModelo, salvarContrato } from "@/lib/actions/contratos";
import {
  CAMPOS_AUTOMATICOS,
  STATUS_CONTRATO,
  novoIdClausula,
  textoPreenchido,
  valoresDosCampos,
  type CategoriaContrato,
  type Clausula,
  type DadosContrato,
  type DadosEmpresaContrato,
  type StatusContrato,
} from "@/lib/contratos";
import { buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { toast } from "@/lib/toast";
import Link from "next/link";
import ContratoDocumento from "@/components/contratos/ContratoDocumento";

const INPUT = "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[16px] sm:text-sm";
const LABEL = "text-[11px] font-bold uppercase text-muted-2";

function Campo({
  rotulo,
  children,
  className = "",
}: {
  rotulo: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className={LABEL}>{rotulo}</span>
      {children}
    </label>
  );
}

export default function ContratoEditor({
  id,
  categoria,
  tituloInicial,
  statusInicial,
  dadosIniciais,
  clausulasIniciais,
  empresa,
  hojeIso,
  assinadoPor,
  assinadoEmTexto,
  linkInicial,
  eventos,
}: {
  id: string;
  categoria: CategoriaContrato;
  tituloInicial: string;
  statusInicial: StatusContrato;
  dadosIniciais: DadosContrato;
  clausulasIniciais: Clausula[];
  empresa: DadosEmpresaContrato;
  hojeIso: string;
  assinadoPor: string | null;
  assinadoEmTexto: string | null;
  linkInicial: string | null;
  eventos: Array<{ rotulo: string; quando: string }>;
}) {
  const [titulo, setTitulo] = useState(tituloInicial);
  const [dados, setDados] = useState(dadosIniciais);
  const [clausulas, setClausulas] = useState(clausulasIniciais);
  const [status, setStatus] = useState(statusInicial);
  const [link, setLink] = useState(linkInicial);
  const [codigoManual, setCodigoManual] = useState<string | null>(null);
  const travado = assinadoPor !== null;
  const [aberta, setAberta] = useState<string | null>(null);
  const [sujo, setSujo] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [nomeModelo, setNomeModelo] = useState<string | null>(null);
  const areas = useRef<Record<string, HTMLTextAreaElement | null>>({});
  // última posição do cursor em cada cláusula (o campo perde o foco ao usar o menu de campos)
  const cursores = useRef<Record<string, number>>({});
  const hoje = useMemo(() => new Date(hojeIso), [hojeIso]);

  const mudarDados = (campo: keyof DadosContrato, valor: string) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setSujo(true);
  };
  const mudarClausula = (cid: string, parte: Partial<Clausula>) => {
    setClausulas((cs) => cs.map((c) => (c.id === cid ? { ...c, ...parte } : c)));
    setSujo(true);
  };
  const mover = (i: number, d: -1 | 1) => {
    setClausulas((cs) => {
      const j = i + d;
      if (j < 0 || j >= cs.length) return cs;
      const n = [...cs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
    setSujo(true);
  };
  const remover = (cid: string) => {
    if (!window.confirm("Remover essa cláusula do contrato?")) return;
    setClausulas((cs) => cs.filter((c) => c.id !== cid));
    setSujo(true);
  };
  const adicionar = () => {
    const nova: Clausula = { id: novoIdClausula(), titulo: "Nova cláusula", texto: "" };
    setClausulas((cs) => [...cs, nova]);
    setAberta(nova.id);
    setSujo(true);
  };
  const inserirCampo = (cid: string, chave: string) => {
    if (!chave) return;
    const ta = areas.current[cid];
    const marca = `{{${chave}}}`;
    const atual = clausulas.find((c) => c.id === cid)?.texto ?? "";
    const pos = Math.min(cursores.current[cid] ?? atual.length, atual.length);
    mudarClausula(cid, { texto: atual.slice(0, pos) + marca + atual.slice(pos) });
    requestAnimationFrame(() => {
      if (ta) {
        ta.focus();
        ta.setSelectionRange(pos + marca.length, pos + marca.length);
      }
    });
  };

  async function gravar(): Promise<boolean> {
    // contrato assinado não muda mais: não há o que salvar (e salvar daria erro e travaria o download do PDF)
    if (travado) return true;
    const r = await salvarContrato(id, { titulo, dados, clausulas });
    if (r?.error) {
      toast(r.error, "erro");
      return false;
    }
    setSujo(false);
    return true;
  }

  const salvar = () =>
    iniciar(async () => {
      if (await gravar()) toast("Contrato salvo");
    });

  // PDF real gerado no servidor: baixa o arquivo direto (no computador e no app instalado),
  // sem passar pela janela de impressão do navegador.
  const baixarPdf = () =>
    iniciar(async () => {
      if (!(await gravar())) return;
      const a = document.createElement("a");
      a.href = `/api/contratos/${id}/pdf`;
      a.download = "";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("Gerando o PDF do contrato...");
    });

  const enviarWhatsapp = () =>
    iniciar(async () => {
      if (!(await gravar())) return;
      const tel = dados.clienteWhatsapp.replace(/\D/g, "");
      if (tel.length < 10) {
        toast("Preencha o WhatsApp do cliente para enviar", "erro");
        return;
      }
      const valores = valoresDosCampos(dados, empresa);
      const msg = `Olá${dados.clienteNome ? `, ${dados.clienteNome.split(" ")[0]}` : ""}! Segue o contrato do seu evento${
        valores.data_evento ? ` do dia ${valores.data_evento}` : ""
      }. Vou enviar o PDF em seguida para você conferir e assinar. ${empresa.nomeFantasia}`;
      const marcarEnviado = async () => {
        if (status === "rascunho") {
          const r = await mudarStatusContrato(id, "enviado");
          if (!r?.error) setStatus("enviado");
        }
      };

      // 1) celular/app instalado: abre a folha de compartilhamento já com o PDF anexado
      try {
        const resp = await fetch(`/api/contratos/${id}/pdf`);
        if (resp.ok) {
          const arquivo = new File([await resp.blob()], "contrato.pdf", { type: "application/pdf" });
          if (navigator.canShare?.({ files: [arquivo] })) {
            await navigator.share({ files: [arquivo], text: msg });
            await marcarEnviado();
            return;
          }
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // a pessoa fechou a folha
      }

      // 2) sem compartilhamento de arquivo: abre o WhatsApp do cliente com a mensagem.
      // Navegação direta (não window.open): no app instalado (PWA) o window.open depois de
      // um passo assíncrono é bloqueado e o botão parecia não fazer nada.
      await marcarEnviado();
      window.location.assign(`https://wa.me/${tel.startsWith("55") ? tel : `55${tel}`}?text=${encodeURIComponent(msg)}`);
    });

  // assinatura online: gera o link único e manda para o cliente pelo WhatsApp (ou copia)
  const obterLink = async (): Promise<string | null> => {
    if (!(await gravar())) return null;
    const r = await gerarLinkAssinatura(id);
    if (r.error || !r.url) {
      toast(r.error ?? "Não foi possível gerar o link", "erro");
      return null;
    }
    setLink(r.url);
    if (status === "rascunho") setStatus("enviado");
    return r.url;
  };

  const enviarParaAssinar = () =>
    iniciar(async () => {
      const url = await obterLink();
      if (!url) return;
      const tel = dados.clienteWhatsapp.replace(/\D/g, "");
      const primeiro = dados.clienteNome.split(" ")[0];
      const msg = `Olá${primeiro ? `, ${primeiro}` : ""}! Segue o contrato do seu evento para você conferir e assinar online (leva 1 minuto): ${url}\nVocê vai precisar do seu CPF e de um código que enviaremos para este WhatsApp.\n${empresa.nomeFantasia}`;
      if (tel.length < 10) {
        await navigator.clipboard?.writeText(url).catch(() => {});
        toast("Link copiado. Cole na conversa com o cliente (preencha o WhatsApp dele para abrir direto)");
        return;
      }
      window.location.assign(`https://wa.me/${tel.startsWith("55") ? tel : `55${tel}`}?text=${encodeURIComponent(msg)}`);
    });

  const copiarLink = () =>
    iniciar(async () => {
      const url = link ?? (await obterLink());
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        toast("Link de assinatura copiado");
      } catch {
        toast("Não foi possível copiar", "erro");
      }
    });

  const darCodigo = () =>
    iniciar(async () => {
      const r = await gerarCodigoManual(id);
      if (r.error || !r.codigo) toast(r.error ?? "Não foi possível gerar o código", "erro");
      else setCodigoManual(r.codigo);
    });

  const desativarLink = () =>
    iniciar(async () => {
      if (!window.confirm("Desativar o link? O cliente não conseguirá mais abrir o contrato por ele.")) return;
      const r = await cancelarLinkAssinatura(id);
      if (r?.error) toast(r.error, "erro");
      else {
        setLink(null);
        toast("Link desativado");
      }
    });

  const copiarTexto = async () => {
    const valores = valoresDosCampos(dados, empresa);
    const corpo = clausulas
      .map((c, i) => `Cláusula ${i + 1}ª. ${c.titulo}. ${textoPreenchido(c.texto, valores)}`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(corpo);
      toast("Texto do contrato copiado");
    } catch {
      toast("Não foi possível copiar", "erro");
    }
  };

  const trocarStatus = (novo: StatusContrato) =>
    iniciar(async () => {
      const r = await mudarStatusContrato(id, novo);
      if (r?.error) toast(r.error, "erro");
      else {
        setStatus(novo);
        toast(`Marcado como ${STATUS_CONTRATO[novo].toLowerCase()}`);
      }
    });

  const guardarModelo = () =>
    iniciar(async () => {
      if (nomeModelo === null) return;
      if (!(await gravar())) return;
      const r = await salvarComoModelo(id, nomeModelo);
      if (r?.error) toast(r.error, "erro");
      else {
        toast("Modelo salvo em \"Meus modelos\"");
        setNomeModelo(null);
      }
    });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {!travado && (
          <button type="button" onClick={salvar} disabled={pendente} className={buttonClass("primary", "sm")}>
            {pendente ? "Salvando..." : sujo ? "Salvar alterações" : "Salvar"}
          </button>
        )}
        {!travado && (
          <button type="button" onClick={enviarParaAssinar} disabled={pendente} className={buttonClass("whatsapp", "sm")}>
            <Icon name="chat" className="h-4 w-4" /> Enviar para assinar online
          </button>
        )}
        {!travado && link && (
          <>
            <button type="button" onClick={copiarLink} disabled={pendente} className={buttonClass("ghost", "sm")}>
              <Icon name="copy" className="h-4 w-4" /> Copiar link
            </button>
            <button type="button" onClick={desativarLink} disabled={pendente} className={buttonClass("ghost", "sm")}>
              Desativar link
            </button>
            <button type="button" onClick={darCodigo} disabled={pendente} className={buttonClass("ghost", "sm")}>
              Gerar código para o cliente
            </button>
          </>
        )}
        <button type="button" onClick={baixarPdf} disabled={pendente} className={buttonClass("secondary", "sm")}>
          <Icon name="download" className="h-4 w-4" /> Baixar PDF
        </button>
        {!travado && (
          <button type="button" onClick={enviarWhatsapp} disabled={pendente} className={buttonClass("secondary", "sm")}>
            <Icon name="chat" className="h-4 w-4" /> Enviar PDF pelo WhatsApp
          </button>
        )}
        <button type="button" onClick={copiarTexto} className={buttonClass("ghost", "sm")}>
          <Icon name="copy" className="h-4 w-4" /> Copiar texto
        </button>
        <Link
          href={`/painel/vagas/nova?contrato=${id}`}
          title="Já preenche data, horário, endereço e descrição da festa para você achar o profissional"
          className={buttonClass("secondary", "sm")}
        >
          <Icon name="userPlus" className="h-4 w-4" /> Criar vaga para este evento
        </Link>
        {travado ? null : nomeModelo === null ? (
          <button type="button" onClick={() => setNomeModelo(titulo)} className={buttonClass("ghost", "sm")}>
            Salvar como meu modelo
          </button>
        ) : (
          <span className="flex items-center gap-2">
            <input
              value={nomeModelo}
              onChange={(e) => setNomeModelo(e.target.value)}
              maxLength={120}
              aria-label="Nome do modelo"
              className="w-56 rounded-md border border-border px-3 py-1.5 text-[16px] sm:text-sm"
            />
            <button type="button" onClick={guardarModelo} disabled={pendente} className={buttonClass("primary", "sm")}>
              Guardar
            </button>
            <button type="button" onClick={() => setNomeModelo(null)} className={buttonClass("ghost", "sm")}>
              Cancelar
            </button>
          </span>
        )}
        {!travado && (
        <span className="ml-auto flex items-center gap-2 text-[12.5px] text-muted">
          <label htmlFor="contrato-status" className="font-bold">
            Status
          </label>
          <select
            id="contrato-status"
            value={status}
            onChange={(e) => trocarStatus(e.target.value as StatusContrato)}
            className="rounded-md border border-border bg-surface px-2 py-1.5 text-[13px] font-semibold text-text"
          >
            {Object.entries(STATUS_CONTRATO).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </span>
        )}
      </div>
      {travado && (
        <p className="mb-4 rounded-lg border border-ok bg-ok-soft px-4 py-3 text-[13.5px] font-semibold text-ok">
          Contrato assinado por {assinadoPor} em {assinadoEmTexto}. Ele não pode mais ser alterado. O PDF já sai com a folha de assinatura.
        </p>
      )}
      {!travado && link && (
        <div className="mb-4 flex flex-col gap-2 text-[12.5px] text-muted">
          <p>
            Link de assinatura ativo (vale 7 dias). O cliente precisa do <b>código</b> (enviado automaticamente ao WhatsApp ou e-mail do contrato) e do <b>CPF</b> para abrir e assinar. Se você mudar o contrato, ele vê a versão nova.
          </p>
          {codigoManual && (
            <p className="rounded-lg border border-border bg-surface px-4 py-3 text-[13px] text-text">
              Código para passar ao cliente: <b className="text-[18px] tracking-[0.2em]">{codigoManual}</b> (vale 24 horas). Use só se o envio automático falhar: a assinatura fica registrada como &quot;código informado pela contratada&quot;.
            </p>
          )}
        </div>
      )}
      {eventos.length > 0 && (
        <details className="mb-4 text-[12.5px] text-muted">
          <summary className="cursor-pointer font-bold">Histórico de acesso ao link</summary>
          <ul className="mt-1 list-disc pl-5">
            {eventos.map((e, i) => (
              <li key={i}>
                {e.quando}: {e.rotulo}
              </li>
            ))}
          </ul>
        </details>
      )}
      {sujo && <p className="mb-3 text-[12.5px] font-semibold text-note-text">Você tem alterações não salvas.</p>}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <fieldset disabled={travado} className="flex w-full min-w-0 flex-col gap-4 border-0 p-0 xl:max-w-[520px]">
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <Campo rotulo="Nome do contrato (só você vê)">
              <input value={titulo} onChange={(e) => { setTitulo(e.target.value); setSujo(true); }} maxLength={180} className={INPUT} />
            </Campo>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-[15px] font-extrabold">Cliente</h2>
            <Campo rotulo="Nome completo">
              <input value={dados.clienteNome} onChange={(e) => mudarDados("clienteNome", e.target.value)} maxLength={180} className={INPUT} autoComplete="off" />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="CPF">
                <input value={dados.clienteCpf} onChange={(e) => mudarDados("clienteCpf", e.target.value)} maxLength={20} inputMode="numeric" className={INPUT} placeholder="000.000.000-00" autoComplete="off" />
              </Campo>
              <Campo rotulo="WhatsApp">
                <input value={dados.clienteWhatsapp} onChange={(e) => mudarDados("clienteWhatsapp", e.target.value)} maxLength={30} inputMode="tel" className={INPUT} placeholder="(21) 99999-0000" autoComplete="off" />
              </Campo>
            </div>
            <Campo rotulo="E-mail do cliente (para receber o código de assinatura)">
              <input type="email" value={dados.clienteEmail} onChange={(e) => mudarDados("clienteEmail", e.target.value)} maxLength={160} className={INPUT} placeholder="cliente@email.com" autoComplete="off" />
            </Campo>
            <Campo rotulo="Endereço do cliente (opcional)">
              <input value={dados.clienteEndereco} onChange={(e) => mudarDados("clienteEndereco", e.target.value)} maxLength={300} className={INPUT} autoComplete="off" />
            </Campo>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-[15px] font-extrabold">Evento e valores</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo rotulo="Data">
                <input type="date" value={dados.dataEvento} onChange={(e) => mudarDados("dataEvento", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Início">
                <input type="time" value={dados.horaInicio} onChange={(e) => mudarDados("horaInicio", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Fim">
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
            <Campo rotulo="Serviços e itens combinados">
              <textarea value={dados.servicos} onChange={(e) => mudarDados("servicos", e.target.value)} maxLength={1500} rows={3} className={INPUT} placeholder="Ex: buffet completo com 6 salgados, 3 doces, bolo e bebidas" />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Valor total (R$)">
                <input value={dados.valorTotal} onChange={(e) => mudarDados("valorTotal", e.target.value)} maxLength={20} inputMode="decimal" className={INPUT} placeholder="3500" />
              </Campo>
              <Campo rotulo="Sinal (R$)">
                <input value={dados.sinal} onChange={(e) => mudarDados("sinal", e.target.value)} maxLength={20} inputMode="decimal" className={INPUT} placeholder="1000" />
              </Campo>
              <Campo rotulo="Sinal até">
                <input type="date" value={dados.sinalPrazo} onChange={(e) => mudarDados("sinalPrazo", e.target.value)} className={INPUT} />
              </Campo>
              <Campo rotulo="Restante até">
                <input type="date" value={dados.restantePrazo} onChange={(e) => mudarDados("restantePrazo", e.target.value)} className={INPUT} />
              </Campo>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold">Cláusulas</h2>
              <button type="button" onClick={adicionar} className="text-[13px] font-bold text-accent-dark underline">
                + Adicionar cláusula
              </button>
            </div>
            <p className="text-[12px] text-muted">Toque numa cláusula para editar o texto. Os campos entre {"{{ }}"} se preenchem sozinhos.</p>
            {clausulas.map((c, i) => {
              const ativa = aberta === c.id;
              return (
                <div key={c.id} className={`rounded-lg border ${ativa ? "border-accent-strong bg-accent-soft/30" : "border-border"}`}>
                  <div className="flex items-center gap-1 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setAberta(ativa ? null : c.id)}
                      aria-expanded={ativa}
                      className="min-h-9 flex-1 text-left text-[13.5px] font-bold"
                    >
                      {i + 1}. {c.titulo || "Sem título"}
                    </button>
                    <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir cláusula" className="h-9 w-9 rounded-md text-muted hover:bg-surface-alt disabled:opacity-30">↑</button>
                    <button type="button" onClick={() => mover(i, 1)} disabled={i === clausulas.length - 1} aria-label="Descer cláusula" className="h-9 w-9 rounded-md text-muted hover:bg-surface-alt disabled:opacity-30">↓</button>
                    <button type="button" onClick={() => remover(c.id)} aria-label="Remover cláusula" className="h-9 w-9 rounded-md text-danger-dark hover:bg-danger-soft">
                      <Icon name="x" className="mx-auto h-4 w-4" />
                    </button>
                  </div>
                  {ativa && (
                    <div className="flex flex-col gap-2 border-t border-border px-3 pb-3 pt-2">
                      <Campo rotulo="Título da cláusula">
                        <input value={c.titulo} onChange={(e) => mudarClausula(c.id, { titulo: e.target.value })} maxLength={120} className={INPUT} />
                      </Campo>
                      <Campo rotulo="Texto">
                        <textarea
                          ref={(el) => {
                            areas.current[c.id] = el;
                          }}
                          value={c.texto}
                          onChange={(e) => mudarClausula(c.id, { texto: e.target.value })}
                          onBlur={(e) => {
                            cursores.current[c.id] = e.target.selectionStart;
                          }}
                          maxLength={6000}
                          rows={6}
                          className={INPUT}
                        />
                      </Campo>
                      <label className="flex items-center gap-2 text-[12.5px] text-muted">
                        <span className="font-bold">Inserir campo automático:</span>
                        <select
                          value=""
                          onChange={(e) => inserirCampo(c.id, e.target.value)}
                          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1.5 text-[13px] text-text"
                        >
                          <option value="">Escolher...</option>
                          {CAMPOS_AUTOMATICOS.map((f) => (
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
        </fieldset>

        <div className="min-w-0 flex-1 rounded-xl bg-surface-alt p-3 sm:p-5">
          <ContratoDocumento empresa={empresa} dados={dados} clausulas={clausulas} categoria={categoria} hoje={hoje} />
          <p className="mt-3 text-center text-[12px] text-muted">
            Prévia ao vivo. Campos em amarelo ainda não foram preenchidos. Modelo de referência: recomendamos revisão por um advogado.
          </p>
        </div>
      </div>
    </>
  );
}
