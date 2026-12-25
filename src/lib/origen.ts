import "server-only";
import { createHash } from "node:crypto";

/** Huella de quien envía, para limitar abusos. Se guarda la huella, nunca la IP. */
export function origenDe(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHash("sha256").update(`${process.env.SAL_HUELLA ?? ""}:${ip}`).digest("hex");
}
