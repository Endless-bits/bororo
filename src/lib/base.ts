import "server-only";

const URL_BASE = process.env.SUPABASE_URL?.replace(/\/$/, "");
const LLAVE = process.env.SUPABASE_PUBLISHABLE_KEY;

export const hayBase = !!(URL_BASE && LLAVE);
export const urlFlyer = (archivo: string) => `${URL_BASE}/storage/v1/object/public/flyers/${encodeURIComponent(archivo)}`;

/**
 * Llama una función de la base. La llave publicable solo sirve para las tres
 * funciones de la migración: con ella no se puede leer ningún dato personal.
 */
export async function llama<T>(funcion: string, datos: Record<string, unknown>): Promise<T> {
  if (!URL_BASE || !LLAVE) throw new Error("Falta configurar Supabase");
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${funcion}`, {
    method: "POST",
    headers: { apikey: LLAVE, "Content-Type": "application/json" },
    body: JSON.stringify(datos),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Supabase ${funcion}: ${r.status}`);
  const texto = await r.text();
  return (texto ? JSON.parse(texto) : null) as T;
}
