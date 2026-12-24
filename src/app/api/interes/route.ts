import { createHash } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { puedeGuardar, llama } from "@/lib/base";
import { avisaEquipo } from "@/lib/correo";

const Interes = z.object({
  evento: z.string().regex(/^[a-z0-9-]{1,120}$/),
  modo: z.enum(["busco", "tengo"]),
  celular: z.string().regex(/^3\d{9}$/),
  cantidad: z.number().int().min(1).max(10),
  tipo: z.string().max(40).nullable(),
  precio: z.number().int().positive().max(99_999_999).nullable(),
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
    const r = await llama<string>("registrar_interes", {
      p_evento: d.evento, p_modo: d.modo, p_celular: d.celular, p_cantidad: d.cantidad,
      p_tipo: d.tipo, p_precio: d.precio, p_acepta: d.acepta, p_origen: origen,
    });
    if (r === "ok") {
      after(() => avisaEquipo(d));
      return responde(200);
    }
    return r === "limite" ? responde(429, r) : responde(404, r);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return responde(502, "base");
  }
}
