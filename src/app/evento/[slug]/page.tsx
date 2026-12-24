import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DatosEvento } from "@/componentes/DatosEvento";
import { PaginaEvento } from "@/componentes/PaginaEvento";
import { SIN_LUGAR } from "@/lib/config";
import { cuando, fechaCorta, pesos } from "@/lib/fechas";
import { traeEventos } from "@/lib/eventos";

export async function generateStaticParams() {
  const { eventos } = await traeEventos();
  return eventos.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/evento/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { eventos } = await traeEventos();
  const e = eventos.find((x) => x.slug === slug);
  if (!e) return {};
  const lugar = e.lugar ?? SIN_LUGAR;
  const precio = e.agotado ? " Boletas agotadas en la boletería." : e.precio ? ` Boletas desde $${pesos(e.precio)}.` : "";
  const description = `${e.nombre} en Cali: ${cuando(e.fecha, e.hora)}, ${lugar}.${precio} Avisa si buscas o tienes boleta.`;
  return {
    title: `Boletas ${e.nombre} Cali – ${lugar} – ${fechaCorta(e.fecha)}`,
    description,
    alternates: { canonical: `/evento/${e.slug}` },
    openGraph: { title: e.nombre, description, url: `/evento/${e.slug}` },
  };
}

export default async function Pagina({ params }: PageProps<"/evento/[slug]">) {
  const { slug } = await params;
  const datos = await traeEventos();
  const ev = datos.eventos.find((x) => x.slug === slug);
  if (!ev) notFound();
  return (
    <>
      <DatosEvento ev={ev} />
      <PaginaEvento ev={ev} {...datos} />
    </>
  );
}
