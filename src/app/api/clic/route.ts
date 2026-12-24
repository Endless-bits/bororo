import { z } from "zod";
import { puedeGuardar, llama } from "@/lib/base";

const Clic = z.object({
  evento: z.string().regex(/^[a-z0-9-]{1,120}$/),
  accion: z.enum(["boleteria", "compartir"]),
});

export async function POST(req: Request) {
  const leido = Clic.safeParse(await req.json().catch(() => null));
  if (!leido.success) return new Response(null, { status: 400 });
  if (puedeGuardar) {
    await llama("contar_clic", { p_evento: leido.data.evento, p_accion: leido.data.accion }).catch((e) =>
      console.error(e instanceof Error ? e.message : e),
    );
  }
  return new Response(null, { status: 204 });
}
