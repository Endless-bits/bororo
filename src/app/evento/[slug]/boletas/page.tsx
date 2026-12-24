import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaEvento } from "@/componentes/PaginaEvento";
import { traeEventos } from "@/lib/eventos";
import { cuando } from "@/lib/fechas";

export async function generateStaticParams() {
  const { eventos } = await traeEventos();
  return eventos.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/evento/[slug]/boletas">): Promise<Metadata> {
  const { slug } = await params;
  const e = (await traeEventos()).eventos.find((x) => x.slug === slug);
  if (!e) return {};
  const title = `Quién vende y quién busca boletas: ${e.nombre}`;
  const description = `${cuando(e.fecha, e.hora)}. Mira en cuánto venden y cuánto pagarían por una boleta.`;
  // Para Google es la misma página del evento.
  return { title, description, alternates: { canonical: `/evento/${e.slug}` }, openGraph: { title, description, url: `/evento/${e.slug}/boletas` } };
}

/** La lista de solicitudes abierta sobre su evento. */
export default async function Boletas({ params }: PageProps<"/evento/[slug]/boletas">) {
  const { slug } = await params;
  const datos = await traeEventos();
  const ev = datos.eventos.find((x) => x.slug === slug);
  if (!ev) notFound();
  return <PaginaEvento ev={ev} {...datos} lista />;
}
