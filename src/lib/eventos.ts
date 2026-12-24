import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { hayBase, llama, urlFlyer } from "./base";
import { INDEXAR, MUESTRA_PRECIOS } from "./config";
import { EJEMPLO } from "./ejemplo";
import { hoyEnCali } from "./fechas";
import type { Solicitud } from "./solicitudes";
import type { Evento } from "./tipos";

type Fila = Evento & { es_ejemplo: boolean };

/**
 * Los eventos publicados. Se refrescan cada 5 minutos: lo que se corrige en
 * Supabase aparece en el sitio sin volver a publicar.
 * `fijo` congela la fecha: solo para comparar el sitio con el prototipo.
 */
export async function traeEventos(): Promise<{ eventos: Evento[]; hoy: string; fijo: boolean }> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("eventos");
  const fija = process.env.FECHA_FIJA;
  const eventos = (await lee()).map((e) => (MUESTRA_PRECIOS ? e : { ...e, precio: null }));
  return { eventos, hoy: fija || hoyEnCali(), fijo: !!fija };
}

async function lee(): Promise<Evento[]> {
  // Los eventos inventados nunca salen en el sitio publicado de verdad.
  if (!hayBase) return INDEXAR ? [] : EJEMPLO;
  const filas = await llama<Fila[]>("vitrina", { p_ciudad: "cali" });
  return filas
    .filter((f) => !(f.es_ejemplo && INDEXAR))
    .map(({ es_ejemplo, ...e }) => {
      const muestra = es_ejemplo ? EJEMPLO.find((x) => x.slug === e.slug) : undefined;
      return {
        ...e,
        flyer: e.flyer && !/^(\/|https?:)/.test(e.flyer) ? urlFlyer(e.flyer) : e.flyer,
        buscan: e.buscan + (muestra?.buscan ?? 0),
        venden: e.venden + (muestra?.venden ?? 0),
      };
    });
}

/** Solicitudes publicadas de un evento. Se refrescan cada minuto, o al instante si alguien publica, cambia o quita una. */
export async function traeSolicitudes(slug: string): Promise<Solicitud[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag(`solicitudes:${slug}`);
  return hayBase ? llama<Solicitud[]>("solicitudes", { p_evento: slug }) : [];
}
