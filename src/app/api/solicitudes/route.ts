import type { NextRequest } from "next/server";
import { traeEventos, traeSolicitudes } from "@/lib/eventos";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("evento") ?? "";
  // Solo eventos que existen: así nadie llena la caché con direcciones inventadas.
  if (!(await traeEventos()).eventos.some((e) => e.slug === slug)) return Response.json({ error: "evento" }, { status: 404 });
  try {
    return Response.json(await traeSolicitudes(slug));
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return Response.json({ error: "base" }, { status: 502 });
  }
}
