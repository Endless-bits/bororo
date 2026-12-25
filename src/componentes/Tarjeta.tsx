import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { SIN_LUGAR } from "@/lib/config";
import { cuando, fechaCorta, partes, pesos } from "@/lib/fechas";
import type { Evento } from "@/lib/tipos";

export type Abrir = (slug: string, e: MouseEvent<HTMLAnchorElement>) => void;

/** El flyer, o la versión tipográfica cuando el evento no tiene. */
/** El flyer grande del evento. La lista de solicitudes usa el mismo para que vuele sin volver a cargar. */
export const ANCHO_FLYER = "(min-width: 1024px) 576px, (min-width: 760px) 440px, 100vw";

export function Flyer({ ev, pasado, sizes, alt = "", urgente }: {
  ev: Evento; pasado?: boolean; sizes: string; alt?: string; urgente?: boolean;
}) {
  return (
    <>
      {ev.flyer ? (
        <Image
          src={ev.flyer} alt={alt} width={800} height={1000} sizes={sizes} draggable={false}
          loading={urgente ? "eager" : "lazy"} fetchPriority={urgente ? "high" : "auto"}
        />
      ) : (
        <span className="tipo" aria-hidden="true">
          <span>{fechaCorta(ev.fecha)}</span>
          <b>{ev.nombre}</b>
          <span>{ev.lugar ?? SIN_LUGAR}</span>
        </span>
      )}
      {pasado && <span className="sello">Finalizado</span>}
    </>
  );
}

export function Tarjeta({ ev, hoy, onAbrir, sizes = "(min-width: 760px) 270px, 50vw" }: {
  ev: Evento; hoy: string; onAbrir?: Abrir; sizes?: string;
}) {
  const p = partes(ev.fecha);
  const pasado = ev.fecha < hoy;
  return (
    <Link
      href={`/evento/${ev.slug}`}
      prefetch={false}
      className={"card tap" + (pasado ? " fin" : "")}
      data-ev={ev.slug}
      onClick={onAbrir && ((e) => onAbrir(ev.slug, e))}
    >
      <span className="num" aria-hidden="true">{p.n}<i>{p.dia.toLowerCase()}</i></span>
      <span className="fly"><Flyer key={ev.slug} ev={ev} pasado={pasado} sizes={sizes} /></span>
      <span className="meta">
        <span className="nm">{ev.nombre}</span>
        <span>{cuando(ev.fecha, ev.hora)}</span>
        <span>{ev.lugar ?? SIN_LUGAR}</span>
        {pasado ? null : ev.agotado ? <span className="pr"><b>Agotado</b></span> : ev.precio ? <span className="pr">Desde <b>${pesos(ev.precio)}</b></span> : null}
      </span>
    </Link>
  );
}
