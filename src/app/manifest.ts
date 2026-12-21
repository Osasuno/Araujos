import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Estamparia Araujos",
    short_name: "Araujos",
    description:
      "Pedidos, producao, artes, insumos e entregas da estamparia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    lang: "pt-BR",
    dir: "ltr",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Atalhos no toque longo do icone: o que a oficina mais abre.
    shortcuts: [
      {
        name: "Producao",
        short_name: "Producao",
        description: "Kanban da oficina",
        url: "/kanban",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Novo pedido",
        short_name: "Novo pedido",
        description: "Registrar encomenda",
        url: "/pedidos/novo",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Entregas",
        short_name: "Entregas",
        description: "Entregas em aberto",
        url: "/entregas",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
