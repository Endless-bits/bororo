/** Todo lo que cambia al definir la marca y el dominio vive aquí. */
export const MARCA = process.env.NEXT_PUBLIC_MARCA || "Bororó";
export const CORREO = process.env.NEXT_PUBLIC_CORREO || "info@bororo.co";
/** Persona o empresa que responde por los datos. Vacío mientras no se defina. */
export const RESPONSABLE = process.env.NEXT_PUBLIC_RESPONSABLE || "";
export const INSTAGRAM = "bororoco";

const dominio = process.env.NEXT_PUBLIC_VERCEL_ENV && "https://www.bororo.co";
/** Dirección pública. bororo.co redirige a www. */
export const SITIO = (process.env.NEXT_PUBLIC_SITIO || dominio || "http://localhost:3000").replace(/\/$/, "");
export const INDEXAR = process.env.NEXT_PUBLIC_INDEXAR === "1";

export const FERIA = { desde: "2026-12-25", hasta: "2026-12-30", texto: "25 al 30 de diciembre" };
export const CATEGORIAS = ["Conciertos", "Fiestas", "Salsa", "Electrónica", "Feria oficial"];
/** Apagado mientras no podamos confirmar cada precio con la boletería. Se conservan en la base. */
export const MUESTRA_PRECIOS = false;
export const SIN_LUGAR = "Lugar por confirmar";
