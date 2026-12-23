import type { MetadataRoute } from "next";
import { INDEXAR, SITIO } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  // Sin dominio se deja rastrear, pero cada página lleva "noindex": así Google sí lee la orden.
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: INDEXAR ? `${SITIO}/sitemap.xml` : undefined };
}
