import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MARCA, SIN_LUGAR } from "@/lib/config";
import { traeEventos } from "@/lib/eventos";
import { cuando, fechaCorta, pesos } from "@/lib/fechas";

export const alt = "Flyer, fecha y lugar del evento";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await traeEventos()).eventos.map((e) => ({ slug: e.slug }));
}

async function flyerIncrustado(flyer: string | null) {
  if (!flyer) return null;
  try {
    const datos = flyer.startsWith("/")
      ? await readFile(join(process.cwd(), "public", flyer))
      : Buffer.from(await (await fetch(flyer, { signal: AbortSignal.timeout(8000) })).arrayBuffer());
    const tipo = datos[0] === 0x89 ? "png" : "jpeg";
    return `data:image/${tipo};base64,${datos.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Vista previa al compartir por WhatsApp y redes. */
export default async function Imagen({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = (await traeEventos()).eventos.find((e) => e.slug === slug);
  const [titulo, texto, logo, flyer] = await Promise.all([
    readFile(join(process.cwd(), "assets/titulo.ttf")),
    readFile(join(process.cwd(), "assets/texto.ttf")),
    readFile(join(process.cwd(), "public/logo.svg")),
    flyerIncrustado(ev?.flyer ?? null),
  ]);
  const nombre = ev?.nombre ?? MARCA;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0B0B0D", color: "#F2F2F2", padding: 40, gap: 52, fontFamily: "Texto" }}>
        {flyer ? (
          <img src={flyer} alt="" width={440} height={550} style={{ borderRadius: 32, objectFit: "cover" }} />
        ) : (
          <div style={{ width: 440, height: 550, borderRadius: 32, background: "#FF5A3C", color: "#0B0B0D", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 36, fontSize: 28 }}>
            <span>{ev ? fechaCorta(ev.fecha) : ""}</span>
            <span style={{ fontFamily: "Titulo", fontSize: 76, lineHeight: 0.9, textTransform: "uppercase" }}>{nombre}</span>
            <span>{ev?.lugar ?? SIN_LUGAR}</span>
          </div>
        )}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "12px 0" }}>
          <img src={`data:image/svg+xml;base64,${logo.toString("base64")}`} alt="" width={290} height={70} />
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <span style={{ fontFamily: "Titulo", fontSize: nombre.length > 32 ? 58 : 74, lineHeight: 0.95, letterSpacing: "-0.025em" }}>{nombre}</span>
            {ev && (
              <div style={{ display: "flex", flexDirection: "column", fontSize: 32, lineHeight: 1.35 }}>
                <span>{cuando(ev.fecha, ev.hora)}</span>
                <span style={{ color: "#A9A9B2" }}>{ev.lugar ?? SIN_LUGAR}</span>
              </div>
            )}
          </div>
          <div style={{ display: "flex" }}>
            {ev?.agotado || ev?.precio ? (
              <span style={{ background: "#FF5A3C", color: "#0B0B0D", borderRadius: 99, padding: "14px 32px", fontSize: 34 }}>{ev.agotado ? "Agotado" : `Desde $${pesos(ev.precio ?? 0)}`}</span>
            ) : null}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Titulo", data: titulo, weight: 900 }, { name: "Texto", data: texto, weight: 600 }] },
  );
}
