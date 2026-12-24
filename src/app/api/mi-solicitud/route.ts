import { revalidateTag } from "next/cache";
import { z } from "zod";
import { llama, puedeGuardar, urlFlyer } from "@/lib/base";
import { PRECIO_MAXIMO, PRECIO_MINIMO, type MiSolicitud } from "@/lib/solicitudes";

const clave = z.string().regex(/^[0-9a-f]{64}$/);
const Pedido = z.discriminatedUnion("accion", [
  z.object({ accion: z.literal("ver"), clave }),
  z.object({ accion: z.literal("cambiar"), clave, cantidad: z.number().int().min(1).max(10), precio: z.number().int().min(PRECIO_MINIMO).max(PRECIO_MAXIMO) }),
  z.object({ accion: z.literal("quitar"), clave, motivo: z.enum(["logrado", "desiste"]) }),
]);

const falla = (estado: number, error: string) => Response.json({ error }, { status: estado });

/** La clave llega en el cuerpo, nunca en la dirección: así no queda en registros ni en la medición. */
export async function POST(req: Request) {
  const leido = Pedido.safeParse(await req.json().catch(() => null));
  if (!leido.success) return falla(400, "datos");
  const d = leido.data;
  if (!puedeGuardar) return falla(503, "solo lectura");
  try {
    if (d.accion === "ver") {
      const s = await llama<MiSolicitud | null>("mi_solicitud", { p_clave: d.clave });
      if (!s) return falla(404, "clave");
      return Response.json({ ...s, flyer: s.flyer && !/^(\/|https?:)/.test(s.flyer) ? urlFlyer(s.flyer) : s.flyer });
    }
    const evento = d.accion === "cambiar"
      ? await llama<string | null>("cambiar_solicitud", { p_clave: d.clave, p_cantidad: d.cantidad, p_precio: d.precio })
      : await llama<string | null>("retirar_solicitud", { p_clave: d.clave, p_motivo: d.motivo });
    if (!evento) return falla(404, "clave");
    revalidateTag(`solicitudes:${evento}`, { expire: 0 });
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return falla(502, "base");
  }
}
