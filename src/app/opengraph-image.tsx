import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Bororó: los eventos de Cali en un solo lugar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Vista previa al compartir la home y las páginas de texto. */
export default async function Imagen() {
  const [titulo, texto, logo] = await Promise.all([
    readFile(join(process.cwd(), "assets/titulo.ttf")),
    readFile(join(process.cwd(), "assets/texto.ttf")),
    readFile(join(process.cwd(), "public/logo.svg")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0B0B0D", color: "#F2F2F2", padding: "72px 72px 64px", fontFamily: "Texto" }}>
        <img src={`data:image/svg+xml;base64,${logo.toString("base64")}`} alt="" width={746} height={180} />
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <span style={{ fontFamily: "Titulo", fontSize: 92, lineHeight: 0.95, letterSpacing: "-0.025em" }}>Los eventos de Cali en un solo lugar</span>
          <span style={{ fontSize: 34, lineHeight: 1.35, color: "#A9A9B2" }}>Conciertos, fiestas, salsa y Feria</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Titulo", data: titulo, weight: 900 }, { name: "Texto", data: texto, weight: 600 }] },
  );
}
