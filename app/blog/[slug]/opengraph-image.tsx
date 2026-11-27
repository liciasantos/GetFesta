import { ImageResponse } from "next/og";
import { ARTIGOS, getArtigo } from "@/lib/blog";

/** Prévia de cada artigo (WhatsApp, Instagram, Google): capa colorida com o
 * título - mesma identidade da capa dentro do site. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Artigo do blog GetFesta";

export function generateStaticParams() {
  return ARTIGOS.map((a) => ({ slug: a.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const artigo = getArtigo((await params).slug);
  const titulo = artigo?.titulo ?? "Blog GetFesta";
  const capa = artigo?.capa ?? { emoji: "🎈", de: "#ff6b4a", para: "#ffb800" };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `linear-gradient(135deg, ${capa.de}, ${capa.para})`,
          padding: 64,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -60,
            bottom: -60,
            width: 420,
            height: 420,
            borderRadius: "50%",
            backgroundColor: "rgba(255,255,255,0.15)",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            backgroundColor: "#ffffff",
            borderRadius: 36,
            padding: 56,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 30, fontWeight: 800, color: "#c8401f", letterSpacing: 2 }}>BLOG GETFESTA</span>
            <span style={{ fontSize: 96 }}>{capa.emoji}</span>
          </div>
          <span style={{ fontSize: titulo.length > 55 ? 58 : 68, fontWeight: 800, color: "#1f2933", lineHeight: 1.1 }}>{titulo}</span>
          <span style={{ fontSize: 28, fontWeight: 600, color: "#6b7684" }}>getfesta.com.br</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
