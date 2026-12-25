import "server-only";
import { createHash } from "node:crypto";
import { esPrueba } from "./base";
import { CORREO, MARCA, SITIO } from "./config";
import { traeEventos } from "./eventos";
import { cuando, pesos } from "./fechas";
import { boletas, type MiSolicitud } from "./solicitudes";
import type { Modo } from "./tipos";

type Aviso = { evento: string; modo: Modo; celular: string; cantidad: number; tipo: string | null; precio: number | null };

/** Nombre del dato, valor y, si se puede tocar, a dónde lleva */
type Dato = [string, string, string?];

const accionDe = (modo: Modo) => (modo === "busco" ? "Busca" : "Tiene");
const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Avisa al equipo por correo que alguien llenó el formulario. El registro ya quedó
 * en la base: si el correo falla, no se pierde nada y la persona no ve un error.
 */
export async function avisaEquipo(d: Aviso): Promise<void> {
  if (!process.env.RESEND_API_KEY) return;
  try {
    const ev = (await traeEventos()).eventos.find((e) => e.slug === d.evento);
    const nombre = ev?.nombre ?? d.evento;
    const que = `${accionDe(d.modo)} ${boletas(d.cantidad)}`;
    const tipo = d.tipo?.trim();
    await envia(`${que}: ${nombre}`, [
      ["Evento", nombre, `${SITIO}/evento/${d.evento}`],
      ...(ev ? ([["Fecha", cuando(ev.fecha, ev.hora)]] as Dato[]) : []),
      ["Aviso", que],
      whatsapp(d.celular),
      ...(tipo ? ([["Tipo de boleta", tipo]] as Dato[]) : []),
      ...(d.precio ? ([["Precio", `$${pesos(d.precio)}`]] as Dato[]) : []),
    ]);
  } catch (e) {
    console.error(`Aviso: ${e instanceof Error ? e.name : "error"}`);
  }
}

const whatsapp = (celular: string): Dato => ["WhatsApp", `+57 ${celular}`, `https://wa.me/57${celular}`];
// Con la hora, repetir un cambio también avisa: no es el mismo correo dos veces.
const hora = (): Dato => ["Hora", new Date().toLocaleString("es-CO", {
  timeZone: "America/Bogota", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit",
})];

/** Avisa que alguien cambió su solicitud desde el enlace privado, con lo de antes y lo de ahora. */
export async function avisaCambio(antes: MiSolicitud, ahora: { cantidad: number; precio: number; tipo: string | null }): Promise<void> {
  if (antes.cantidad === ahora.cantidad && antes.precio === ahora.precio && antes.tipo === ahora.tipo) return;
  const cambio = (a: string, b: string) => (a === b ? b : `${a} → ${b}`);
  await envia(`Cambió su solicitud: ${antes.nombre}`, [
    ["Evento", antes.nombre, `${SITIO}/evento/${antes.evento}`],
    ["Aviso", `${accionDe(antes.modo)} ${cambio(boletas(antes.cantidad), boletas(ahora.cantidad))}`],
    ["Precio por boleta", cambio(antes.precio ? `$${pesos(antes.precio)}` : "Sin precio", `$${pesos(ahora.precio)}`)],
    ...(antes.tipo || ahora.tipo ? ([["Tipo de boleta", cambio(antes.tipo ?? "Sin tipo", ahora.tipo ?? "Sin tipo")]] as Dato[]) : []),
    whatsapp(antes.celular),
    hora(),
  ]);
}

/** Avisa que alguien quitó su solicitud, para no escribirle por algo que ya resolvió. */
export async function avisaRetiro(s: MiSolicitud, motivo: "logrado" | "desiste"): Promise<void> {
  const busca = s.modo === "busco";
  const razon = motivo === "logrado" ? (busca ? "Ya la consiguió" : "Ya la vendió") : busca ? "Ya no la busca" : "Ya no la vende";
  await envia(`Quitó su solicitud: ${s.nombre}`, [
    ["Evento", s.nombre, `${SITIO}/evento/${s.evento}`],
    ["Motivo", razon],
    ["Solicitud", `${busca ? "Buscaba" : "Tenía"} ${boletas(s.cantidad)}`],
    ...(s.precio ? ([["Precio por boleta", `$${pesos(s.precio)}`]] as Dato[]) : []),
    ...(s.tipo ? ([["Tipo de boleta", s.tipo]] as Dato[]) : []),
    whatsapp(s.celular),
    hora(),
  ]);
}

export type Interesado = {
  solicitud: number; modo: Modo; cantidad: number; tipo: string | null; precio: number;
  evento: string; nombre: string; fecha: string; hora: string;
  /** Número de quien publicó. Falta si CLAVE_AVISOS no coincide con la de la base */
  publico: string | null;
};

const chat = (celular: string, texto: string) => `https://wa.me/57${celular}?text=${encodeURIComponent(texto)}`;

/** Avisa que a alguien le interesa una solicitud: los dos números y los mensajes listos para escribirles. */
export async function avisaInteres(s: Interesado, celular: string, precioVisto: number): Promise<void> {
  const vende = s.modo === "tengo", una = s.cantidad === 1;
  const que = [boletas(s.cantidad), s.tipo].filter(Boolean).join(" ");
  const precio = `$${pesos(s.precio)}${una ? "" : " cada una"}`;
  const hola = `Hola, te escribimos de ${MARCA}.`;
  const primero = vende
    ? `${hola} A alguien le ${una ? "interesa tu" : `interesan tus ${s.cantidad}`} ${una ? "boleta" : "boletas"}${s.tipo ? ` ${s.tipo}` : ""} para “${s.nombre}”, a ${precio}. ¿${una ? "Sigue disponible" : "Siguen disponibles"}? Si quieres, le pasamos tu número para que hablen.`
    : `${hola} Publicaste que buscas ${que} para “${s.nombre}”, hasta ${precio}, y alguien quiere ofrecerte. ¿Todavía buscas? Si quieres, le pasamos tu número para que hablen.`;
  const segundo = vende
    ? `${hola} ${una ? "La" : `Las ${s.cantidad}`} ${una ? "boleta" : "boletas"}${s.tipo ? ` ${s.tipo}` : ""} para “${s.nombre}” ${una ? "sigue disponible" : "siguen disponibles"}, a ${precio}. ¿Le pasamos tu número a quien vende y te damos el suyo?`
    : `${hola} Quien busca ${que} para “${s.nombre}” todavía ${una ? "la" : "las"} necesita y pagaría hasta ${precio}. ¿Le pasamos tu número y te damos el suyo?`;
  const quien = vende ? "Quien vende" : "Quien busca", otro = vende ? "A quien le interesa" : "Quien ofrece";
  await envia(`${vende ? "Le interesa una boleta" : "Ofrece una boleta"}: ${s.nombre}`, [
    ["Evento", s.nombre, `${SITIO}/evento/${s.evento}`],
    ["Fecha", cuando(s.fecha, s.hora)],
    ["Solicitud", `${vende ? "En venta" : "Buscan"}: ${boletas(s.cantidad)}`],
    ...(s.tipo ? ([["Tipo de boleta", s.tipo]] as Dato[]) : []),
    ["Precio por boleta", `$${pesos(s.precio)}${precioVisto === s.precio ? "" : ` (esta persona vio $${pesos(precioVisto)})`}`],
    s.publico ? [quien, `+57 ${s.publico}`, `https://wa.me/57${s.publico}`] : [quien, `Búscalo en Supabase: tabla interesados, id ${s.solicitud}`],
    [otro, `+57 ${celular}`, `https://wa.me/57${celular}`],
    ...(s.publico === celular ? ([["Ojo", "Es el mismo número que publicó la solicitud"]] as Dato[]) : []),
    hora(),
    ...(s.publico ? ([["Primero", `Escribirle a ${vende ? "quien vende" : "quien busca"}`, chat(s.publico, primero)]] as Dato[]) : []),
    ["Si acepta", `Escribirle a ${vende ? "quien le interesa" : "quien ofrece"}`, chat(celular, segundo)],
  ]);
}

async function envia(asunto: string, datos: Dato[]): Promise<void> {
  const llave = process.env.RESEND_API_KEY;
  if (!llave) return;
  try {
    const copias = (process.env.COPIA_AVISOS ?? "").split(",").map((c) => c.trim()).filter(Boolean);
    // Las pruebas no llegan al buzón del equipo: solo a COPIA_AVISOS.
    if (esPrueba && !copias.length) return;
    const cuerpo = JSON.stringify({
      from: `${MARCA} <${process.env.CORREO_AVISOS || "avisos@bororo.co"}>`,
      to: esPrueba ? copias : [CORREO],
      ...(copias.length && !esPrueba ? { cc: copias } : {}),
      subject: esPrueba ? `[PRUEBA] ${asunto}` : asunto,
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
