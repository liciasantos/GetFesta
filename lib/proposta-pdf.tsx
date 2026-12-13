import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatarTelefone, dataBR, moeda, montarTexto, lerValor, type CategoriaContrato, type DadosEmpresaContrato } from "@/lib/contratos";
import {
  AVISO_PROPOSTA,
  CATEGORIAS_PROPOSTA,
  calcularTotais,
  valoresDaProposta,
  type DadosProposta,
  type ItemProposta,
  type Secao,
} from "@/lib/propostas";
import { IconeInstagram, IconeSite, IconeTelefone, limparInstagram, limparSite, logoParaPdf } from "@/lib/contrato-pdf";

/** Proposta comercial em PDF (A4), gerada no servidor: logo e contatos da empresa no topo,
 * resumo do evento, tabela de itens com total, seções editáveis e rodapé da GetFesta. */

const TINTA = "#1b1f24";
const CINZA = "#6b7684";
const LINHA = "#cfd5dc";
const DESTAQUE = "#f6efe9";
const N = "Helvetica";
const B = "Helvetica-Bold";

const s = StyleSheet.create({
  page: { paddingTop: 42, paddingBottom: 86, paddingHorizontal: 42, fontFamily: N, fontSize: 9.2, color: TINTA },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 30 },
  logo: { width: 44, height: 44, objectFit: "contain" },
  inicial: { width: 44, height: 44, borderRadius: 8, backgroundColor: "#f1e6df", alignItems: "center", justifyContent: "center" },
  contatos: { flexDirection: "row", gap: 22 },
  contato: { fontSize: 7, textTransform: "uppercase", letterSpacing: 0.4, lineHeight: 1.4, maxWidth: 130 },
  contatoRot: { fontFamily: B, color: TINTA },
  titulo: { fontFamily: B, fontSize: 24, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: -0.5 },
  sub: { marginTop: 6, fontSize: 9.5, color: CINZA, lineHeight: 1.4 },
  resumo: { marginTop: 18, backgroundColor: DESTAQUE, borderRadius: 6, padding: 12, flexDirection: "row", flexWrap: "wrap" },
  resumoItem: { width: "50%", marginBottom: 6, paddingRight: 8 },
  rot: { fontFamily: B, fontSize: 6.8, textTransform: "uppercase", letterSpacing: 0.5, color: CINZA },
  val: { fontSize: 9.4, marginTop: 1.5 },
  secTitulo: { fontFamily: B, fontSize: 10, textTransform: "uppercase", marginTop: 20, marginBottom: 6 },
  tHead: { flexDirection: "row", borderBottomWidth: 0.8, borderBottomColor: TINTA, paddingBottom: 4 },
  tRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINHA, paddingVertical: 5 },
  cDesc: { flex: 1, paddingRight: 8 },
  cQtd: { width: 38, textAlign: "right" },
  cUnit: { width: 78, textAlign: "right" },
  cSub: { width: 86, textAlign: "right" },
  th: { fontFamily: B, fontSize: 7, textTransform: "uppercase", letterSpacing: 0.4, color: CINZA },
  totais: { marginTop: 8, alignSelf: "flex-end", width: 230 },
  totLinha: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totFinal: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, paddingHorizontal: 8, marginTop: 4, backgroundColor: TINTA, borderRadius: 4 },
  totFinalTxt: { fontFamily: B, fontSize: 11, color: "#ffffff" },
  secao: { marginBottom: 4 },
  texto: { lineHeight: 0.8, textAlign: "left" },
  negrito: { fontFamily: B },
  fecho: { marginTop: 22, lineHeight: 1.5 },
  rodapeFio: { position: "absolute", left: 42, right: 42, bottom: 62, height: 0.6, backgroundColor: LINHA },
  rodapeSite: { position: "absolute", left: 42, bottom: 50, width: 511, height: 12 },
  rodapeTxt: { fontFamily: B, fontSize: 7 },
  aviso: { position: "absolute", left: 42, right: 42, bottom: 24, fontSize: 6.2, lineHeight: 1.35, color: CINZA, textAlign: "justify" },
});

type Props = {
  empresa: DadosEmpresaContrato;
  categoria: CategoriaContrato;
  dados: DadosProposta;
  itens: ItemProposta[];
  secoes: Secao[];
  hoje: Date;
  logoPng: string | null;
};

function PropostaPdf({ empresa, categoria, dados, itens, secoes, hoje, logoPng }: Props) {
  const valores = valoresDaProposta(dados, itens, empresa);
  const totais = calcularTotais(itens, dados.desconto);
  const nomeEmpresa = empresa.nomeFantasia || empresa.razaoSocial;
  const instagram = limparInstagram(empresa.instagram);
  const site = limparSite(empresa.site);
  const telefone = formatarTelefone(empresa.telefone);
  const titulo = CATEGORIAS_PROPOSTA[categoria].titulo;
  const emissao = hoje.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const itensVisiveis = itens.filter((i) => i.descricao.trim() !== "" || i.valorUnit.trim() !== "");
  const resumo: Array<[string, string]> = [
    ["Data do evento", valores.data_evento],
    ["Horário", valores.horario],
    ["Local", valores.local_evento],
    ["Convidados", valores.convidados],
  ];

  return (
    <Document title={dados.clienteNome ? `${titulo} - ${dados.clienteNome}` : titulo} author={nomeEmpresa} creator="GetFesta" producer="GetFesta">
      <Page size="A4" style={s.page}>
        <View style={s.topo}>
          {logoPng ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={logoPng} style={s.logo} />
          ) : (
            <View style={s.inicial}>
              <Text style={{ fontFamily: B, fontSize: 18, color: "#b9532f" }}>{nomeEmpresa[0]?.toUpperCase()}</Text>
            </View>
          )}
          <View style={s.contatos}>
            {instagram !== "" && (
              <View style={s.contato}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <IconeInstagram />
                  <Text style={s.contatoRot}>Instagram</Text>
                </View>
                <Text>{instagram}</Text>
              </View>
            )}
            {site !== "" && (
              <View style={s.contato}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <IconeSite />
                  <Text style={s.contatoRot}>Site</Text>
                </View>
                <Text>{site}</Text>
              </View>
            )}
            {telefone !== "" && (
              <View style={s.contato}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <IconeTelefone />
                  <Text style={s.contatoRot}>Telefone</Text>
                </View>
                <Text>{telefone}</Text>
              </View>
            )}
          </View>
        </View>

        <Text style={s.titulo}>{titulo}</Text>
        <Text style={s.sub}>
          Para <Text style={s.negrito}>{dados.clienteNome.trim() || "[Nome do cliente]"}</Text> · emitida em {emissao}
          {dados.validade ? ` · válida até ${dataBR(dados.validade)}` : ""}
        </Text>

        <View style={s.resumo}>
          {resumo.map(([rotulo, valor]) =>
            valor ? (
              <View key={rotulo} style={s.resumoItem}>
                <Text style={s.rot}>{rotulo}</Text>
                <Text style={s.val}>{valor}</Text>
              </View>
            ) : null
          )}
          {resumo.every(([, v]) => !v) && <Text style={{ color: CINZA }}>Preencha os dados do evento para aparecerem aqui.</Text>}
        </View>

        <Text style={s.secTitulo}>Itens e valores</Text>
        <View style={s.tHead}>
          <Text style={[s.th, s.cDesc]}>Descrição</Text>
          <Text style={[s.th, s.cQtd]}>Qtd.</Text>
          <Text style={[s.th, s.cUnit]}>Valor unit.</Text>
          <Text style={[s.th, s.cSub]}>Subtotal</Text>
        </View>
        {itensVisiveis.map((i) => {
          const unit = lerValor(i.valorUnit);
          const linha = totais.linhas.find((l) => l.id === i.id);
          return (
            <View key={i.id} style={s.tRow} wrap={false}>
              <Text style={s.cDesc}>{i.descricao || "-"}</Text>
              <Text style={s.cQtd}>{i.quantidade.trim() || "1"}</Text>
              <Text style={s.cUnit}>{unit !== null ? moeda(unit) : "a combinar"}</Text>
              <Text style={s.cSub}>{linha?.subtotal != null ? moeda(linha.subtotal) : "-"}</Text>
            </View>
          );
        })}
        <View style={s.totais} wrap={false}>
          {totais.desconto > 0 && (
            <>
              <View style={s.totLinha}>
                <Text>Subtotal</Text>
                <Text>{moeda(totais.subtotal)}</Text>
              </View>
              <View style={s.totLinha}>
                <Text>Desconto</Text>
                <Text>- {moeda(totais.desconto)}</Text>
              </View>
            </>
          )}
          <View style={s.totFinal}>
            <Text style={s.totFinalTxt}>Total</Text>
            <Text style={s.totFinalTxt}>{moeda(totais.total)}</Text>
          </View>
        </View>

        {secoes.map((c) => (
          <View key={c.id} style={s.secao} wrap={false}>
            <Text style={s.secTitulo}>{c.titulo}</Text>
            <Text style={s.texto}>
              {montarTexto(c.texto, valores).map((p, k) =>
                p.campo && !p.vazio ? (
                  <Text key={k} style={s.negrito}>
                    {p.texto}
                  </Text>
                ) : (
                  <Text key={k}>{p.texto}</Text>
                )
              )}
            </Text>
          </View>
        ))}

        <View style={s.fecho} wrap={false}>
          <Text>Ficamos à disposição para qualquer ajuste. Será um prazer fazer parte do seu evento!</Text>
          <Text style={[s.negrito, { marginTop: 6 }]}>{nomeEmpresa}</Text>
          {telefone !== "" && <Text style={{ color: CINZA }}>{telefone}</Text>}
        </View>

        <View style={s.rodapeFio} fixed />
        <View style={s.rodapeSite} fixed>
          <Text style={s.rodapeTxt} render={({ pageNumber, totalPages }) => `getfesta.com.br     |     Página ${pageNumber} de ${totalPages}`} />
        </View>
        <Text style={s.aviso} fixed>
          {AVISO_PROPOSTA}
        </Text>
      </Page>
    </Document>
  );
}

export async function gerarPropostaPdf(props: Omit<Props, "logoPng">): Promise<Buffer> {
  const logoPng = await logoParaPdf(props.empresa.logoUrl);
  return renderToBuffer(<PropostaPdf {...props} logoPng={logoPng} />);
}
