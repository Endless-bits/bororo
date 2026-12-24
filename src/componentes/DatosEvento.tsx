import { SITIO } from "@/lib/config";
import type { Evento } from "@/lib/tipos";

/** Datos estructurados para que Google muestre el evento con fecha y lugar. */
export function DatosEvento({ ev }: { ev: Evento }) {
  const url = `${SITIO}/evento/${ev.slug}`;
  const datos = [
    {
      "@context": "https://schema.org",
      "@type": "Event",
      name: ev.nombre,
      startDate: `${ev.fecha}T${ev.hora}:00-05:00`,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      url,
      image: ev.flyer ? [new URL(ev.flyer, SITIO).href] : undefined,
      description: ev.descripcion || undefined,
      location: {
        "@type": "Place",
        name: ev.lugar ?? "Lugar por confirmar, Cali",
        address: { "@type": "PostalAddress", streetAddress: ev.direccion ?? undefined, addressLocality: "Cali", addressRegion: "Valle del Cauca", addressCountry: "CO" },
      },
      performer: ev.artistas.filter((a) => !/por confirmar/i.test(a)).map((name) => ({ "@type": "PerformingGroup", name })),
      // La oferta es la de la boletería oficial: este sitio no vende.
      offers: ev.boleteria
        ? { "@type": "Offer", url: ev.boleteria, availability: ev.agotado ? "https://schema.org/SoldOut" : undefined, price: ev.precio ?? undefined, priceCurrency: ev.precio ? "COP" : undefined }
        : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Eventos en Cali", item: SITIO },
        { "@type": "ListItem", position: 2, name: ev.nombre, item: url },
      ],
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />;
}
