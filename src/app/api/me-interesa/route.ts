import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { llama, puedeGuardar } from "@/lib/base";
import { avisaInteres, type Interesado } from "@/lib/correo";
import { origenDe } from "@/lib/origen";

const Pedido = z.object({
  evento: z.string().regex(/^[a-z0-9-]{1,120}$/),
  solicitud: z.uuid(),
  celular: z.string().regex(/^3\d{9}$/),
  /** El precio que tenía a la vista: si cambió mientras miraba, el equipo lo sabe */
  precio: z.number().int().positive(),
  acepta: z.literal(true),
  web: z.string().optional(),
});

const falla = (estado: number, error: string) => Response.json({ error }, { status: estado });

export async function POST(req: Request) {
  const leido = Pedido.safeParse(await req.json().catch(() => null));
  if (!leido.success) return falla(400, "datos");
  const d = leido.data;
  // Un robot llenó el campo invisible: se le dice que sí y no se guarda nada.
  if (d.web) return Response.json({ ok: true });
  if (!puedeGuardar) return falla(503, "solo lectura");
  try {
    const r = await llama<{ estado: string; nueva?: boolean; aviso?: Interesado }>("me_interesa", {
      p_solicitud: d.solicitud, p_celular: d.celular, p_acepta: d.acepta,
      p_origen: origenDe(req), p_clave: process.env.CLAVE_AVISOS ?? "",
    });
    if (r.estado === "fuera") {
      revalidateTag(`solicitudes:${d.evento}`, { expire: 0 });
      return falla(410, "fuera");
    }
    if (r.estado !== "ok" || !r.aviso) return falla(429, "limite");
    const aviso = r.aviso;
    if (r.nueva) after(() => avisaInteres(aviso, d.celular, d.precio));
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return falla(502, "base");
  }
}
