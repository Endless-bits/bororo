import "server-only";
import { createHash } from "node:crypto";
import { CORREO, MARCA, SITIO } from "./config";
import { traeEventos } from "./eventos";
import { cuando, pesos } from "./fechas";
import type { Modo } from "./tipos";

type Aviso = { evento: string; modo: Modo; celular: string; cantidad: number; tipo: string | null; precio: number | null };

const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Avisa al equipo por correo que alguien llenó el formulario. El registro ya quedó
 * en la base: si el correo falla, no se pierde nada y la persona no ve un error.
 */
export async function avisaEquipo(d: Aviso): Promise<void> {
  const llave = process.env.RESEND_API_KEY;
  if (!llave) return;
  try {
    const ev = (await traeEventos()).eventos.find((e) => e.slug === d.evento);
    const nombre = ev?.nombre ?? d.evento;
    const accion = d.modo === "busco" ? "Busca" : "Tiene";
    const boletas = `${d.cantidad} ${d.cantidad === 1 ? "boleta" : "boletas"}`;
    const tipo = d.tipo?.trim();
    const datos: [string, string, string?][] = [
      ["Evento", nombre, `${SITIO}/evento/${d.evento}`],
      ...(ev ? ([["Fecha", cuando(ev.fecha, ev.hora)]] as [string, string][]) : []),
      ["Aviso", `${accion} ${boletas}`],
      ["WhatsApp", `+57 ${d.celular}`, `https://wa.me/57${d.celular}`],
      ...(tipo ? ([["Tipo de boleta", tipo]] as [string, string][]) : []),
      ...(d.precio ? ([["Precio", `$${pesos(d.precio)}`]] as [string, string][]) : []),
    ];
    const copias = (process.env.COPIA_AVISOS ?? "").split(",").map((c) => c.trim()).filter(Boolean);
    const cuerpo = JSON.stringify({
      from: `${MARCA} <${process.env.CORREO_AVISOS || "avisos@bororo.co"}>`,
      to: [CORREO],
      ...(copias.length ? { cc: copias } : {}),
      subject: `${accion} ${boletas}: ${nombre}`,
      text: datos.map(([k, v, url]) => `${k}: ${v}${url ? ` (${url})` : ""}`).join("\n"),
      html: `<table style="font:16px/1.5 sans-serif;border-collapse:collapse">${datos.map(([k, v, url]) =>
        `<tr><td style="padding:4px 16px 4px 0;color:#666">${k}</td><td><b>${url ? `<a href="${url}">${seguro(v)}</a>` : seguro(v)}</b></td></tr>`).join("")}</table>`,
    });
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${llave}`,
        "Content-Type": "application/json",
        "User-Agent": "bororo/1.0",
        // El mismo formulario enviado dos veces en 24 horas manda un solo correo.
        "Idempotency-Key": createHash("sha256").update(cuerpo).digest("hex"),
      },
      body: cuerpo,
      signal: AbortSignal.timeout(8000),
    });
    // Solo el código: el registro de errores no debe guardar datos de la persona.
    if (!r.ok) console.error(`Resend: ${r.status}`);
  } catch (e) {
    console.error(`Resend: ${e instanceof Error ? e.name : "error"}`);
  }
}
