import { createHash } from "node:crypto";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { puedeGuardar, llama } from "@/lib/base";
import { avisaEquipo } from "@/lib/correo";
import { PRECIO_MAXIMO, PRECIO_MINIMO, tipoValido } from "@/lib/solicitudes";

const Interes = z.object({
  evento: z.string().regex(/^[a-z0-9-]{1,120}$/),
  modo: z.enum(["busco", "tengo"]),
  celular: z.string().regex(/^3\d{9}$/),
  cantidad: z.number().int().min(1).max(10),
  tipo: z.string().max(40).refine(tipoValido).nullable(),
  precio: z.number().int().min(PRECIO_MINIMO).max(PRECIO_MAXIMO),
  acepta: z.literal(true),
  web: z.string().optional(),
});

const responde = (estado: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status: estado });

export async function POST(req: Request) {
  const leido = Interes.safeParse(await req.json().catch(() => null));
  if (!leido.success) return responde(400, "datos");
  const d = leido.data;
  // Un robot llenó el campo invisible: se le dice que sí y no se guarda nada.
  if (d.web) return responde(200);
  if (!puedeGuardar) return responde(503, "solo lectura");

  // Se guarda una huella, nunca la IP.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const origen = createHash("sha256").update(`${process.env.SAL_HUELLA ?? ""}:${ip}`).digest("hex");
  try {
    const r = await llama<{ estado: string; clave?: string }>("publicar_solicitud", {
      p_evento: d.evento, p_modo: d.modo, p_celular: d.celular, p_cantidad: d.cantidad,
      p_tipo: d.tipo, p_precio: d.precio, p_acepta: d.acepta, p_origen: origen,
    });
    if (r.estado === "ok") {
      revalidateTag(`solicitudes:${d.evento}`, { expire: 0 });
      after(() => avisaEquipo(d));
      return Response.json({ ok: true, clave: r.clave });
    }
    return r.estado === "limite" ? responde(429, r.estado) : responde(404, r.estado);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return responde(502, "base");
  }
}
