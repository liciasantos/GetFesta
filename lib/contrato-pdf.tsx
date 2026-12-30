import { Circle, Document, Image, Page, Path, Rect, renderToBuffer, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import sharp from "sharp";
import {
  AVISO_GETFESTA,
  CATEGORIAS_CONTRATO,
  dataPorExtenso,
  formatarTelefone,
  montarTexto,
  valoresDosCampos,
  type CategoriaContrato,
  type Clausula,
  type DadosContrato,
  type DadosEmpresaContrato,
} from "@/lib/contratos";
import { cpfMascarado, dataHoraBR, ROTULO_CANAL, type AceiteEmpresaContrato, type AssinaturaContrato } from "@/lib/assinatura";

/** Contrato em PDF de verdade (A4), gerado no servidor: diagramação editorial
 * em duas colunas (título e partes à esquerda, cláusulas à direita), logo e
 * contatos da empresa no topo e, em todas as páginas, rodapé com o site da
 * GetFesta, o aviso de que a plataforma é só uma ferramenta e a paginação. */

const TINTA = "#1b1f24";
const CINZA = "#6b7684";
const LINHA = "#cfd5dc";
const N = "Helvetica";
const B = "Helvetica-Bold";

const s = StyleSheet.create({
  page: { paddingTop: 42, paddingBottom: 86, paddingHorizontal: 42, fontFamily: N, fontSize: 8.6, color: TINTA },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 46 },
  logo: { width: 40, height: 40, objectFit: "contain" },
  inicial: { width: 40, height: 40, borderRadius: 8, backgroundColor: "#f1e6df", alignItems: "center", justifyContent: "center" },
  contatos: { flexDirection: "row", gap: 26 },
  contato: { fontSize: 7, textTransform: "uppercase", letterSpacing: 0.4, lineHeight: 1.4, maxWidth: 130 },
  contatoRot: { fontFamily: B, color: TINTA },
  corpo: { paddingLeft: 168 },
  lateral: { position: "absolute", left: 0, top: 0, width: 150 },
  titulo: { fontFamily: B, fontSize: 19, lineHeight: 1.08, textTransform: "uppercase", letterSpacing: -0.4 },
  parteRot: { fontFamily: B, fontSize: 6.8, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 22 },
  parteTxt: { fontSize: 7.6, textTransform: "uppercase", lineHeight: 1.35, color: TINTA },
  intro: { marginBottom: 14, textAlign: "justify", lineHeight: 0.78 },
  clausula: { marginBottom: 12 },
  clausulaTitulo: { fontFamily: B, fontSize: 8.6, textTransform: "uppercase", marginBottom: 3 },
  texto: { textAlign: "justify", lineHeight: 0.78 },
  negrito: { fontFamily: B },
  fecho: { marginTop: 8, textAlign: "justify", lineHeight: 0.78 },
  assinaturas: { flexDirection: "row", gap: 26, marginTop: 44 },
  assinatura: { flex: 1, borderTopWidth: 0.8, borderTopColor: TINTA, paddingTop: 4, fontSize: 8 },
  assinaturaRot: { fontSize: 6.8, color: CINZA, textTransform: "uppercase", letterSpacing: 0.4 },
  rodapeFio: { position: "absolute", left: 42, right: 42, bottom: 62, height: 0.6, backgroundColor: LINHA },
  rodapeSite: { position: "absolute", left: 42, bottom: 50, width: 511, height: 12 },
  rodapeTxt: { fontFamily: B, fontSize: 7 },
  folha: { marginTop: 22, borderWidth: 0.8, borderColor: TINTA, padding: 10 },
  folhaTitulo: { fontFamily: B, fontSize: 8.6, textTransform: "uppercase", marginBottom: 5 },
  folhaLinha: { fontSize: 7.6, marginBottom: 2.5 },
  folhaHash: { fontSize: 6.2, color: CINZA, marginTop: 3 },
  aviso: { position: "absolute", left: 42, right: 42, bottom: 24, fontSize: 6.2, lineHeight: 1.35, color: CINZA, textAlign: "justify" },
});

export function IconeInstagram() {
  return (
    <Svg width={9} height={9} viewBox="0 0 12 12" style={{ marginRight: 3 }}>
      <Rect x={0.8} y={0.8} width={10.4} height={10.4} rx={3.2} stroke={TINTA} strokeWidth={1.1} fill="none" />
      <Circle cx={6} cy={6} r={2.5} stroke={TINTA} strokeWidth={1.1} fill="none" />
      <Circle cx={9} cy={3} r={0.7} fill={TINTA} />
    </Svg>
  );
}

export function IconeSite() {
  return (
    <Svg width={9} height={9} viewBox="0 0 12 12" style={{ marginRight: 3 }}>
      <Circle cx={6} cy={6} r={5} stroke={TINTA} strokeWidth={1.1} fill="none" />
      <Path d="M1 6h10M6 1c2 2 2 8 0 10M6 1c-2 2-2 8 0 10" stroke={TINTA} strokeWidth={0.9} fill="none" />
    </Svg>
  );
}

export function IconeTelefone() {
  return (
    <Svg width={9} height={9} viewBox="0 0 12 12" style={{ marginRight: 3 }}>
      <Path d="M2.5 1.5h2l1 2.5-1.2.9a6 6 0 0 0 2.8 2.8l.9-1.2 2.5 1v2a1 1 0 0 1-1 1A8.500 8.500 0 0 1 1.500 2.500a1 1 0 0 1 1-1Z" stroke={TINTA} strokeWidth={1} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}

/** Logo da empresa como PNG (o react-pdf não lê webp): devolve data URI ou null. */
export async function logoParaPdf(logoUrl: string | null): Promise<string | null> {
  if (!logoUrl) return null;
  try {
    let bruto: Buffer;
    if (logoUrl.startsWith("data:")) {
      bruto = Buffer.from(logoUrl.split(",")[1] ?? "", "base64");
    } else if (/^https?:\/\//.test(logoUrl)) {
      const r = await fetch(logoUrl);
      if (!r.ok) return null;
      bruto = Buffer.from(await r.arrayBuffer());
    } else {
      return null;
    }
    const png = await sharp(bruto).resize(240, 240, { fit: "inside" }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export function limparInstagram(v: string) {
  const t = v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/$/, "");
  return t ? (t.startsWith("@") ? t : `@${t}`) : "";
}

export function limparSite(v: string) {
  return v.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

type Props = {
  empresa: DadosEmpresaContrato;
  dados: DadosContrato;
  clausulas: Clausula[];
  categoria: CategoriaContrato;
  hoje: Date;
  logoPng: string | null;
  assinatura?: (AssinaturaContrato & { assinadoEm: Date }) | null;
  /** aceite eletrônico da empresa (Contratada), registrado ao liberar o contrato para assinatura */
  aceiteEmpresa?: AceiteEmpresaContrato | null;
};

function ContratoPdf({ empresa, dados, clausulas, categoria, hoje, logoPng, assinatura, aceiteEmpresa }: Props) {
  const valores = valoresDosCampos(dados, empresa);
  const nomeEmpresa = empresa.razaoSocial || empresa.nomeFantasia;
  const cliente = dados.clienteNome.trim() || "[Nome do cliente]";
  const instagram = limparInstagram(empresa.instagram);
  const site = limparSite(empresa.site);
  const telefone = formatarTelefone(empresa.telefone);

  return (
    <Document title={dados.clienteNome ? `${CATEGORIAS_CONTRATO[categoria].titulo} - ${dados.clienteNome}` : CATEGORIAS_CONTRATO[categoria].titulo} author={nomeEmpresa} creator="GetFesta" producer="GetFesta">
      <Page size="A4" style={s.page}>
        {/* topo: logo e contatos (só na primeira página) */}
        <View style={s.topo}>
          {logoPng ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={logoPng} style={s.logo} />
          ) : (
            <View style={s.inicial}>
              <Text style={{ fontFamily: B, fontSize: 18, color: "#b9532f" }}>{empresa.nomeFantasia[0]?.toUpperCase()}</Text>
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

        <View style={s.corpo}>
          {/* coluna lateral (só aparece na primeira página): título e partes */}
          <View style={s.lateral}>
            <Text style={s.titulo}>{CATEGORIAS_CONTRATO[categoria].titulo}</Text>
            <Text style={s.parteRot}>Contratada</Text>
            <Text style={s.parteTxt}>{nomeEmpresa}</Text>
            <Text style={s.parteTxt}>CNPJ {empresa.cnpj}</Text>
            <Text style={s.parteRot}>Contratante</Text>
            <Text style={s.parteTxt}>{cliente}</Text>
            {dados.clienteCpf.trim() !== "" && <Text style={s.parteTxt}>CPF {dados.clienteCpf.trim()}</Text>}
          </View>

          <Text style={s.intro}>
            <Text style={s.negrito}>CONTRATADA: </Text>
            {nomeEmpresa}, inscrita no CNPJ {empresa.cnpj}
            {empresa.endereco ? `, com sede em ${empresa.endereco}` : ""}
            {empresa.representante ? `, representada por ${empresa.representante}` : ""}.{"\n"}
            <Text style={s.negrito}>CONTRATANTE: </Text>
            {cliente}
            {dados.clienteCpf.trim() ? `, CPF ${dados.clienteCpf.trim()}` : ""}
            {dados.clienteEndereco.trim() ? `, residente em ${dados.clienteEndereco.trim()}` : ""}
            {dados.clienteWhatsapp.trim() ? `, contato ${dados.clienteWhatsapp.trim()}` : ""}.{"\n"}
            As partes acima combinam o seguinte:
          </Text>

          {clausulas.map((c, i) => (
            <View key={c.id} style={s.clausula} wrap={false}>
              <Text style={s.clausulaTitulo}>
                {i + 1}. {c.titulo}
              </Text>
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

          <View wrap={false}>
            <Text style={s.fecho}>E, por estarem de acordo, as partes assinam este contrato em duas vias.</Text>
            <Text style={{ marginTop: 4 }}>
              {empresa.foro ? `${empresa.foro}, ` : ""}
              {dataPorExtenso(hoje)}.
            </Text>
            <View style={s.assinaturas}>
              <View style={s.assinatura}>
                <Text>{nomeEmpresa}</Text>
                <Text style={s.assinaturaRot}>
                  Contratada{assinatura && aceiteEmpresa ? ` - aceite eletrônico em ${dataHoraBR(new Date(aceiteEmpresa.em))}` : ""}
                </Text>
              </View>
              <View style={s.assinatura}>
                <Text>{assinatura ? assinatura.nome : cliente}</Text>
                <Text style={s.assinaturaRot}>
                  Contratante{assinatura ? ` - assinado eletronicamente em ${dataHoraBR(assinatura.assinadoEm)}` : ""}
                </Text>
              </View>
            </View>
          </View>
          {assinatura && (
            <View style={s.folha} wrap={false}>
              <Text style={s.folhaTitulo}>Folha de assinatura eletrônica</Text>
              <Text style={s.folhaLinha}>Contratante (signatário): {assinatura.nome}</Text>
              <Text style={s.folhaLinha}>CPF: {cpfMascarado(assinatura.cpf)}</Text>
              <Text style={s.folhaLinha}>Data e hora (Brasília): {dataHoraBR(assinatura.assinadoEm)}</Text>
              {assinatura.canal ? <Text style={s.folhaLinha}>Confirmação de identidade: CPF conferido e {ROTULO_CANAL[assinatura.canal]}.</Text> : null}
              {assinatura.ip ? <Text style={s.folhaLinha}>Endereço IP: {assinatura.ip}</Text> : null}
              {aceiteEmpresa ? (
                <>
                  <Text style={{ ...s.folhaLinha, marginTop: 4 }}>
                    Contratada: {nomeEmpresa}, CNPJ {empresa.cnpj}
                    {aceiteEmpresa.representante ? `, representada por ${aceiteEmpresa.representante}` : ""}.
                  </Text>
                  <Text style={s.folhaLinha}>
                    Aceite eletrônico da contratada ao liberar o contrato para assinatura: {dataHoraBR(new Date(aceiteEmpresa.em))} (Brasília)
                    {aceiteEmpresa.ip ? `, IP ${aceiteEmpresa.ip}` : ""}.
                  </Text>
                </>
              ) : null}
              <Text style={s.folhaLinha}>
                Assinatura eletrônica simples, feita pelo link enviado pela contratada, com aceite expresso do contratante (Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º).
              </Text>
              <Text style={s.folhaHash}>Impressão digital do documento (SHA-256): {assinatura.hash}</Text>
            </View>
          )}
        </View>

        {/* rodapé em todas as páginas: site da GetFesta, paginação e aviso */}
        <View style={s.rodapeFio} fixed />
        <View style={s.rodapeSite} fixed>
          <Text style={s.rodapeTxt} render={({ pageNumber, totalPages }) => `getfesta.com.br     |     Página ${pageNumber} de ${totalPages}`} />
        </View>
        <Text style={s.aviso} fixed>
          {AVISO_GETFESTA}
        </Text>
      </Page>
    </Document>
  );
}

export async function gerarContratoPdf(props: Omit<Props, "logoPng">): Promise<Buffer> {
  const logoPng = await logoParaPdf(props.empresa.logoUrl);
  return renderToBuffer(<ContratoPdf {...props} logoPng={logoPng} />);
}
