import type { Modo } from "./tipos";

/** Lo que cualquiera puede ver de una solicitud: nunca nombre ni número. */
export type Solicitud = {
  /** Para decir cuál interesa. Falta en las que acaba de publicar esta persona. */
  id?: string;
  /** La publicó esta persona en esta visita */
  propia?: true;
  modo: Modo; cantidad: number; precio: number; tipo: string | null; desde: string;
};

/** Lo que ve quien abre su enlace privado. */
export type MiSolicitud = {
  modo: Modo; cantidad: number; precio: number | null; tipo: string | null; celular: string;
  evento: string; nombre: string; flyer: string | null; fecha: string; hora: string;
};

/** Color según el precio por boleta. `hasta` incluye el valor. */
export const RANGOS = [
  { texto: "Hasta $100 mil", hasta: 100_000, color: "#4BD396" },
  { texto: "$100 a $250 mil", hasta: 250_000, color: "#7FA6FF" },
  { texto: "$250 a $400 mil", hasta: 400_000, color: "#FF9A4D" },
  { texto: "$400 mil a $1 millón", hasta: 1_000_000, color: "#FFD84A" },
  { texto: "Más de $1 millón", hasta: Infinity, color: "#FF8FC7" },
];
export const rangoDe = (precio: number) => RANGOS.findIndex((r) => precio <= r.hasta);

export const PRECIO_MINIMO = 1000;
export const PRECIO_MAXIMO = 99_999_999;

/** El tipo se publica tal cual: no puede llevar un teléfono ni un enlace. La base repite esta regla. */
export const tipoValido = (t: string) => t.replace(/\D/g, "").length < 5 && !/@|:\/\/|www\.|\.com|\.co\b|wa\.me/i.test(t);

/** En venta, primero las más baratas; quienes buscan, primero los que más pagan. */
export const ordena = (xs: Solicitud[], modo: Modo) =>
  xs.filter((s) => s.modo === modo).sort((a, b) => (modo === "tengo" ? a.precio - b.precio : b.precio - a.precio));

export const boletas = (n: number) => `${n} ${n === 1 ? "boleta" : "boletas"}`;

export function haceCuanto(desde: string, ahora = Date.now()) {
  const h = Math.floor((ahora - new Date(desde).getTime()) / 36e5);
  if (h < 1) return "hace poco";
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}
