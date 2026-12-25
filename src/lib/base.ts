import "server-only";

const URL_BASE = process.env.SUPABASE_URL?.replace(/\/$/, "");
const LLAVE = process.env.SUPABASE_PUBLISHABLE_KEY;

export const hayBase = !!(URL_BASE && LLAVE);
/** true = conectado a la base de prueba (solo la rama dev). El sitio principal nunca lo es. */
export const esPrueba = process.env.BASE_DE_PRUEBA === "1" && process.env.VERCEL_ENV !== "production";
/**
 * staging y las demás vistas previas leen los mismos eventos que el sitio principal,
 * pero no guardan: sus pruebas se mezclarían con los datos reales.
 */
export const puedeGuardar = hayBase && (!process.env.VERCEL || process.env.VERCEL_ENV === "production" || esPrueba);
export const urlFlyer = (archivo: string) => `${URL_BASE}/storage/v1/object/public/flyers/${encodeURIComponent(archivo)}`;

/** Funciones que solo leen datos públicos: también sirven en las vistas previas. */
const LECTURA = ["vitrina", "solicitudes"];

/**
 * Llama una función de la base. La llave publicable solo sirve para las
 * funciones de las migraciones: con ella no se puede leer ningún dato personal.
 */
export async function llama<T>(funcion: string, datos: Record<string, unknown>): Promise<T> {
  if (!URL_BASE || !LLAVE) throw new Error("Falta configurar Supabase");
  if (!LECTURA.includes(funcion) && !puedeGuardar) throw new Error("Este ambiente es de solo lectura");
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
