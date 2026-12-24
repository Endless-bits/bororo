import type { Metadata, Viewport } from "next";
import { Anybody, Hanken_Grotesk } from "next/font/google";
import { INDEXAR, MARCA, SITIO } from "@/lib/config";
import { Foco } from "@/componentes/Foco";
import { Medicion } from "@/componentes/Medicion";
import "./estilos.css";

const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: `Eventos en Cali y boletas para la Feria | ${MARCA}`, template: `%s | ${MARCA}` },
  description:
    "Los eventos de Cali en un solo lugar: conciertos, fiestas, salsa y Feria de Cali. Mira fechas y lugares, y avisa si buscas o tienes boleta.",
  openGraph: { type: "website", locale: "es_CO", siteName: MARCA },
  robots: INDEXAR ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0B0B0D", colorScheme: "dark" };

export default function Raiz({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${anybody.variable} ${hanken.variable}`}>
      <body>{children}<Foco /><Medicion /></body>
    </html>
  );
}
