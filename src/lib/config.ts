/** Todo lo que cambia al definir la marca y el dominio vive aquí. */
export const MARCA = process.env.NEXT_PUBLIC_MARCA || "Bororó";
export const CORREO = process.env.NEXT_PUBLIC_CORREO || "[CORREO]";
export const RESPONSABLE = process.env.NEXT_PUBLIC_RESPONSABLE || "[RESPONSABLE]";

const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
const provisional = vercel && `https://${vercel}`;
/** Dirección pública. Sin dominio definitivo el sitio no se deja indexar. */
export const SITIO = (process.env.NEXT_PUBLIC_SITIO || provisional || "http://localhost:3000").replace(/\/$/, "");
export const INDEXAR = process.env.NEXT_PUBLIC_INDEXAR === "1";

export const FERIA = { desde: "2026-12-25", hasta: "2026-12-30", texto: "25 al 30 de diciembre" };
export const CATEGORIAS = ["Conciertos", "Fiestas", "Salsa", "Electrónica", "Feria oficial"];
export const SIN_LUGAR = "Lugar por confirmar";
