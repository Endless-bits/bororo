import type { Evento } from "./tipos";

/** Dónde queda cada lugar de ejemplo: latitud y longitud, según OpenStreetMap. */
const PUNTOS: Record<string, [number, number]> = {
  "Teatro al Aire Libre Los Cristales": [3.44476, -76.54652],
  "Arena Cañaveralejo": [3.41061, -76.54834],
  "Estadio Pascual Guerrero": [3.42991, -76.54112],
  "Teatro Municipal": [3.44918, -76.53582],
  "Centro de Eventos Valle del Pacífico": [3.52838, -76.49758],
  "Teatro Jorge Isaacs": [3.45319, -76.53219],
};

/**
 * Eventos INVENTADOS del prototipo. Solo se usan mientras no haya base de datos
 * conectada, para trabajar el diseño. Nunca se deben publicar como reales.
 */
const e = (
  slug: string, nombre: string, fecha: string, hora: string, lugar: string | null, precio: number | null,
  categorias: string[], artistas: string[], descripcion: string, buscan: number, venden: number,
  destacado: number | null = null, rueda: number | null = null, flyer: string | null = `/flyers/${slug}.jpg`,
): Evento => ({
  slug, nombre, fecha, hora, lugar, direccion: null,
  latitud: lugar ? PUNTOS[lugar]?.[0] : null, longitud: lugar ? PUNTOS[lugar]?.[1] : null, precio, categorias, artistas, descripcion, flyer,
  agotado: slug === "super", boleteria: "https://example.com/boleteria", destacado, rueda, buscan, venden,
});

export const EJEMPLO: Evento[] = [
  e("previa", "Previa de Feria", "2026-12-19", "20:00", "Teatro al Aire Libre Los Cristales", 40000, ["Conciertos", "Fiestas"], ["Los del Bulevar", "DJ Guadual"], "El calentamiento antes de la Feria, al aire libre y con la ciudad de fondo.", 0, 0),
  e("salsa", "Noche de salsa: orquestas en vivo", "2026-12-25", "20:00", "Arena Cañaveralejo", 95000, ["Salsa", "Conciertos", "Feria oficial"], ["Orquesta La Quinta", "Los del Bulevar", "Son de la Sexta"], "Tres orquestas, una pista grande y salsa de principio a fin. Ven con zapatos de bailar.", 34, 12, 2, 3),
  e("super", "Superconcierto de la Feria", "2026-12-26", "18:00", "Estadio Pascual Guerrero", 180000, ["Conciertos", "Feria oficial"], ["Orquesta La Quinta", "Son de la Sexta", "DJ Guadual"], "La noche grande de la Feria: varias tarimas, artistas invitados y el estadio lleno.", 128, 41, 1, 1),
  e("techno", "Techno bajo las estrellas", "2026-12-27", "22:00", null, 70000, ["Electrónica", "Fiestas"], ["Marea Fría", "Nube Roja (live)"], "Techno al aire libre hasta que amanezca. El lugar se anuncia unos días antes.", 57, 9, 4, 2),
  e("tributo", "Tributo a la salsa clásica", "2026-12-28", "19:30", "Teatro Municipal", 60000, ["Salsa", "Conciertos", "Feria oficial"], ["Son de la Sexta", "Cuarteto de cuerdas invitado"], "Los clásicos de siempre con piano, cuerdas y metales, para oír sentado o de pie.", 18, 6, null, 5),
  e("remate", "Remate de Feria", "2026-12-30", "16:00", null, null, ["Fiestas", "Feria oficial"], ["DJ Guadual", "Artistas por confirmar"], "La última de la Feria, de tarde a noche. Pronto confirmamos lugar y boletería.", 45, 0, null, 6),
  e("blanco", "Fiesta de blanco, fin de año", "2026-12-31", "21:00", "Centro de Eventos Valle del Pacífico", 250000, ["Fiestas"], ["Orquesta La Quinta", "Marea Fría"], "Recibe el año de blanco, con orquesta, DJ y brindis a la medianoche.", 83, 22, 3, 4),
  e("sinflyer", "Evento sin flyer", "2027-01-08", "21:00", null, 45000, ["Fiestas"], ["Artistas por confirmar"], "Así se ve un evento cuando el organizador todavía no publica su flyer.", 5, 1, null, null, null),
  e("enero", "Concierto de enero", "2027-01-16", "20:00", "Teatro Jorge Isaacs", 120000, ["Conciertos"], ["Nube Roja", "Invitados por confirmar"], "El primer concierto grande del año, en el centro de Cali.", 21, 8, null, 7),
];
