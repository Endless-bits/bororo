"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** La búsqueda y los filtros viajan en la dirección: se quitan para no enviar lo que alguien escribió. */
function sinBusqueda(e: BeforeSendEvent) {
  const u = new URL(e.url);
  u.search = "";
  // El enlace privado de una solicitud va después del #.
  u.hash = "";
  return { ...e, url: u.href };
}

/** Cuenta las visitas con Vercel Web Analytics, sin cookies. Solo funciona publicado en Vercel. */
export function Medicion() {
  return process.env.NEXT_PUBLIC_VERCEL_ENV ? <Analytics beforeSend={sinBusqueda} /> : null;
}
