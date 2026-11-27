import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GetFesta — quem faz sua festa acontecer",
    short_name: "GetFesta",
    description:
      "Marketplace que conecta clientes a fornecedores de festas e eventos — sem custo para quem contrata.",
    id: "/",
    start_url: "/?utm_source=app&utm_medium=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    categories: ["lifestyle", "business"],
    background_color: "#1F2933",
    theme_color: "#1F2933",
    lang: "pt-BR",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
