import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/config";
import { traeEventos } from "@/lib/eventos";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { eventos } = await traeEventos();
  return [{ url: SITIO, changeFrequency: "daily", priority: 1 }, ...eventos.map((e) => ({ url: `${SITIO}/evento/${e.slug}` }))];
}
