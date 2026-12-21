import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { RegistrarSW } from "@/components/registrar-sw";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Estamparia Araujos",
    template: "%s · Estamparia Araujos",
  },
  description: "Pedidos, producao, artes, insumos e entregas da estamparia.",
  applicationName: "Estamparia Araujos",
  appleWebApp: {
    capable: true,
    title: "Araujos",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  // Sistema interno: nao deve aparecer em busca.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
  // A oficina usa o celular com a mao suja de tinta; permitir zoom ajuda.
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
